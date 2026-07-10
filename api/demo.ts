/**
 * api/demo.ts — drive the API handler in-process and PROVE the brief's validation points. `npm run api:demo`.
 *
 * No network: it calls the Web-`Fetch` handler directly with `Request` objects (exactly what a Worker does),
 * then checks, against the source artifacts, that:
 *   - responses are the existing Publication Artifacts, byte-for-byte (no second representation)   [A1]
 *   - a subtree view equals the snapshot's subtree exactly — provenance & class intact, nothing computed [A2]
 *   - reservoirs are never a district fact (attributed_to_district:false, INV-6)                    [A3]
 *   - publication status + Dataset Versions are visible at the HTTP layer (INV-8, D4)               [A4]
 *   - the API is cacheable (conditional GET → 304) and version-negotiated (404/406/405)             [A5-A7]
 *   - it regenerates from the same Dataset Versions without changing (deterministic manifest id)    [A8]
 *   - search resolves over the prebuilt index                                                       [A9]
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildApi, DATA_ROOT } from './build.ts';
import { fingerprintOnly } from './platform/compile.ts';
import { createHandler } from './platform/server.ts';
import { FilesystemStorageAdapter, latestManifestPath, loadApi } from './platform/node-adapter.ts';
import { buildIndexes } from './observatory/indexes.ts';
import { buildApiMeta } from './observatory/manifest.ts';
import { buildRoutes, snapshotKeys as keysOf } from './observatory/routes.ts';
import { loadSnapshotSet as loadSet } from './observatory/snapshots.ts';

const PUNE = 'in-mh-pune';
let passed = 0;
let failed = 0;
function check(label: string, cond: boolean, detail = ''): void {
  if (cond) { passed++; console.log(`   ✓ ${label}${detail ? ' — ' + detail : ''}`); }
  else { failed++; console.log(`   ✗ ${label}${detail ? ' — ' + detail : ''}`); }
}

type Hit = { status: number; headers: Headers; text: string; json: any };
async function hit(handler: (r: Request) => Promise<Response>, path: string, init?: RequestInit): Promise<Hit> {
  const res = await handler(new Request(`http://localhost${path}`, init));
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* 304 / empty */ }
  return { status: res.status, headers: res.headers, text, json };
}

async function main(): Promise<void> {
  console.log('═══ Water Security Atlas — Observatory API · demonstration ═══\n');

  // Ensure a fresh, compiled manifest, then load + build the handler.
  await buildApi({ quiet: true });
  const api = loadApi(latestManifestPath(DATA_ROOT), DATA_ROOT);
  const handler = createHandler(api);
  const set = loadSet();
  const keys = keysOf(set);

  console.log(`\n── Discovery ─────────────────────────────────────────────`);
  const root = await hit(handler, '/');
  console.log(`GET /  →  ${root.status}  (${root.json.endpoints.length} endpoints, ${root.json.districts.length} districts, ${root.json.datasets.length} datasets)`);
  console.log(`  contract version: ${root.json.contract.api_version}   ·   data version: ${root.json.meta.source_artifact_id}`);

  console.log(`\n── [A1] A response IS the Publication Artifact, byte-for-byte ─`);
  const district = await hit(handler, `/v1/districts/${PUNE}`);
  const rawSnapshot = readFileSync(join(DATA_ROOT, keys.district(PUNE)), 'utf8');
  check('GET /v1/districts/in-mh-pune returns the snapshot verbatim', district.text === rawSnapshot, `${district.text.length} bytes, identical to ${keys.district(PUNE)}`);
  console.log(`   ETag: ${district.headers.get('etag')}   Cache-Control: ${district.headers.get('cache-control')}`);
  console.log(`   X-Artifact-Key: ${district.headers.get('x-artifact-key')}`);

  console.log(`\n── [A2] A subtree view = the snapshot's subtree (no computation, provenance intact) ─`);
  const rainfall = await hit(handler, `/v1/districts/${PUNE}/rainfall`);
  const snap = JSON.parse(rawSnapshot);
  check('GET …/rainfall equals snapshot #/indicators exactly', JSON.stringify(rainfall.json) === JSON.stringify(snap.indicators));
  const obs = rainfall.json[0].series[0].observations[0];
  const srcObs = snap.indicators[0].series[0].observations[0];
  check('the served figure is byte-identical to the snapshot atom', JSON.stringify(obs) === JSON.stringify(srcObs), `${obs.value} ${obs.unit}`);
  console.log(`   value ${obs.value} ${obs.unit}  ·  class '${obs.uncertainty_class}'  ·  provenance_id ${obs.provenance_id}  (carried, not stripped)`);
  console.log(`   series citation → ${snap.indicators[0].series[0].provenance.citation_text.slice(0, 90)}…`);

  console.log(`\n── [A3] Reservoirs are NEVER a district fact (INV-6, honesty) ─`);
  const reservoirs = await hit(handler, `/v1/districts/${PUNE}/reservoirs`);
  check('GET …/reservoirs is flagged attributed_to_district:false', reservoirs.json.attributed_to_district === false);
  console.log(`   scope: ${reservoirs.json.scope}   ·   ${reservoirs.json.note.slice(0, 96)}…`);

  console.log(`\n── [A4] Publication + Dataset Versions visible at the HTTP layer (INV-8 / D4) ─`);
  check('X-WSA-Publication header says blocked', district.headers.get('x-wsa-publication') === 'blocked (INV-8)', district.headers.get('x-wsa-publication') ?? '');
  check('X-WSA-Dataset-Versions header lists the 3 pinned versions', (district.headers.get('x-wsa-dataset-versions') ?? '').split(',').length === 3, district.headers.get('x-wsa-dataset-versions') ?? '');
  const datasets = await hit(handler, '/v1/datasets');
  check('GET /v1/datasets = set manifest #/inputs (pinned versions)', datasets.json.length === set.manifest.inputs.length && datasets.json[0].version_id === set.manifest.inputs[0]?.version_id);

  console.log(`\n── [A5] Cacheable — conditional GET returns 304 ─`);
  const etag = district.headers.get('etag')!;
  const conditional = await hit(handler, `/v1/districts/${PUNE}`, { headers: { 'If-None-Match': etag } });
  check('If-None-Match: <etag> → 304 Not Modified', conditional.status === 304, `etag ${etag}`);

  console.log(`\n── [A6/A7] Version + content negotiation, read-only ─`);
  const v2 = await hit(handler, '/v2/districts');
  check('GET /v2/districts → 404 naming supported versions', v2.status === 404 && v2.json.links.supported_versions.includes('v1'));
  const notJson = await hit(handler, `/v1/districts/${PUNE}`, { headers: { Accept: 'text/html' } });
  check('Accept: text/html → 406 Not Acceptable', notJson.status === 406);
  const post = await hit(handler, '/v1/health', { method: 'POST' });
  check('POST → 405 Method Not Allowed (read-only)', post.status === 405);

  console.log(`\n── [A8] Reproducible — same Dataset Versions → same manifest, unchanged responses ─`);
  const meta = buildApiMeta(set.manifest);
  const routes = buildRoutes(set);
  const generated = buildIndexes(set, routes, meta);
  const adapter = new FilesystemStorageAdapter(DATA_ROOT);
  const fp = await fingerprintOnly({ routes, generated, meta, readArtifact: (k) => adapter.read(k) });
  check('recomputed content fingerprint matches the compiled manifest', fp === api.manifest.content_fingerprint, api.manifest.manifest_id);

  console.log(`\n── [A9] Search over the prebuilt index ─`);
  const search = await hit(handler, '/v1/search?q=pune');
  check("GET /v1/search?q=pune finds the Pune district", search.json.results.some((r: any) => r.id === PUNE), `${search.json.count} results`);

  console.log(`\n── Health ────────────────────────────────────────────────`);
  const health = await hit(handler, '/v1/health');
  console.log(`GET /v1/health → ${health.status}  status=${health.json.status}  publishable=${health.json.publication.is_publishable}  routes=${health.json.route_count}`);
  console.log(`  dataset versions: ${health.json.dataset_versions.map((d: any) => d.version_id).join(', ')}`);

  console.log(`\n${failed === 0 ? '✔' : '✗'} ${passed} checks passed, ${failed} failed.  API serves only publication artifacts; computes nothing; publishes nothing (INV-8).`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('\n✗ API DEMO HALTED:', err instanceof Error ? err.message : err);
  process.exit(1);
});

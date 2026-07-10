/**
 * api/build.ts — compile the Water Security Atlas API (build-time). `npm run api:build`.
 *
 * The whole build: load the immutable District Snapshot set (the API's sole input) → project the route map
 * and the generated index artifacts → run the faithfulness gates → prove determinism → write the route
 * manifest + index artifacts under data/api/<manifestId>/. It emits NO copy of the district data; the routes
 * point at the existing snapshot artifacts. This is Phase 5 (Build): compute once, so the runtime computes nothing.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { compileManifest, fingerprintOnly } from './platform/compile.ts';
import { FilesystemStorageAdapter } from './platform/node-adapter.ts';
import type { RouteManifest } from './platform/types.ts';
import { buildIndexes, assertFaithful } from './observatory/indexes.ts';
import { buildApiMeta, COMPILER_VERSION } from './observatory/manifest.ts';
import { buildRoutes } from './observatory/routes.ts';
import { loadSnapshotSet, REPO_ROOT } from './observatory/snapshots.ts';

export const DATA_ROOT = join(REPO_ROOT, 'data');

export async function buildApi(opts: { quiet?: boolean } = {}): Promise<{ manifest: RouteManifest; dir: string }> {
  const log = opts.quiet ? () => {} : (s: string) => console.log(s);

  log('▶ Load — the immutable District Snapshot set (the API serves these; it reads nothing else)');
  const set = loadSnapshotSet();
  log(`  loaded ${set.manifest.snapshot_set_id} · ${set.districts.length} districts · publishable=${set.manifest.is_publishable}`);

  const meta = buildApiMeta(set.manifest);
  const routes = buildRoutes(set);
  const generated = buildIndexes(set, routes, meta);

  log('▶ Faithfulness gates — pointers resolve · reservoirs stay regional (INV-6) · publication blocked (INV-8) · registries carry no figures');
  assertFaithful(set, generated);
  log(`  ✓ gates passed (${routes.length} routes, ${generated.length} generated index artifacts)`);

  const adapter = new FilesystemStorageAdapter(DATA_ROOT);
  const readArtifact = (k: string) => adapter.read(k);

  log('▶ Determinism gate — compute the content fingerprint twice, independently (INV-7 / T5)');
  const fp1 = await fingerprintOnly({ routes, generated, meta, readArtifact });
  const fp2 = await fingerprintOnly({ routes, generated, meta, readArtifact });
  if (fp1 !== fp2) throw new Error('NON-DETERMINISTIC API compile — two computations disagreed (INV-7).');
  log(`  ✓ identical fingerprint (${fp1.slice(0, 16)})`);

  log('▶ Compile — content-address the route manifest + write the generated index artifacts');
  const { manifest, files } = await compileManifest({ routes, generated, meta, compilerVersion: COMPILER_VERSION, readArtifact });
  if (manifest.content_fingerprint !== fp1) throw new Error('Compile fingerprint diverged from the determinism gate.');

  for (const f of files) {
    const abs = join(DATA_ROOT, f.relPath);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, f.text);
  }
  const dir = join(DATA_ROOT, 'api', manifest.manifest_id);
  log(`  ✓ minted API manifest ${manifest.manifest_id} → ${dir}`);
  log(`    routes: ${manifest.routes.length} · generated artifacts: ${files.length - 1} · data copies: 0`);
  return { manifest, dir };
}

// Run directly (npm run api:build)
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('═══ Water Security Atlas — Observatory API · compile (v1) ═══\n');
  buildApi()
    .then(({ manifest }) => {
      console.log('\n▶ Routes');
      for (const r of manifest.routes) console.log(`  GET ${r.path.padEnd(38)} → ${r.strategy}${r.pointer ? ' ' + r.pointer : ''}`);
      console.log(`\n✔ API compiled (${manifest.manifest_id}). Serve it with \`npm run api:serve\`. Nothing published (INV-8).`);
    })
    .catch((err) => {
      console.error('\n✗ API BUILD HALTED:', err instanceof Error ? err.message : err);
      process.exit(1);
    });
}

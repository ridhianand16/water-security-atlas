/**
 * verify-determinism.ts — proves INV-7 / T5 for ANY dataset: a fixed raw snapshot yields
 * byte-identical Observations and the SAME content-addressed Dataset Version id on every re-run.
 *
 * Runs the deterministic stages (1→2→3) twice against the already-captured raw snapshot (no
 * network — acquisition is the only non-deterministic boundary, which is why we snapshot). This
 * is the regression anchor for B02: `npm run verify -- rainfall` must still mint B01's exact id.
 *
 *   npm run verify                 # rainfall (default)
 *   npm run verify -- reservoir    # CWC reservoir storage
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PATHS } from './lib/canon.ts';
import { resolveSpec } from './datasets/index.ts';
import type { DatasetSpec } from './lib/spec.ts';
import type { RetrievalManifest } from './lib/types.ts';
import { parse } from './stages/01-parse.ts';
import { reconcile } from './stages/02-reconcile.ts';
import { mint } from './stages/03-mint.ts';

function latestRawSnapshot(spec: DatasetSpec): { snapshotPath: string; manifest: RetrievalManifest } {
  const base = join(PATHS.raw, spec.sourceSlug);
  const dirs = readdirSync(base)
    .map((d) => join(base, d))
    .filter((d) => statSync(d).isDirectory())
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (dirs.length === 0) throw new Error(`no raw snapshot under ${base} — run Stage 0 first.`);
  const dir = dirs[0]!;
  return {
    snapshotPath: join(dir, 'snapshot.ndjson'),
    manifest: JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as RetrievalManifest,
  };
}

async function once(spec: DatasetSpec): Promise<{ versionId: string; fingerprint: string }> {
  const { snapshotPath, manifest } = latestRawSnapshot(spec);
  const { stagingPath } = await parse(spec, snapshotPath, manifest.raw_snapshot_sha256);
  const rec = await reconcile(spec, stagingPath, manifest.raw_snapshot_sha256, manifest);
  const res = await mint(spec, rec, manifest);
  return { versionId: res.versionId, fingerprint: res.contentFingerprint };
}

async function main(): Promise<void> {
  const spec = resolveSpec(process.argv[2]);
  console.log(`Determinism check (INV-7): running Stages 1→3 twice on the same raw snapshot (${spec.datasetName})…\n`);
  const a = await once(spec);
  const b = await once(spec);
  console.log(`\n  run 1: ${a.versionId}  (fingerprint ${a.fingerprint.slice(0, 16)})`);
  console.log(`  run 2: ${b.versionId}  (fingerprint ${b.fingerprint.slice(0, 16)})`);
  if (a.versionId !== b.versionId || a.fingerprint !== b.fingerprint) {
    console.error('\n✗ NON-DETERMINISTIC — build failure (INV-7).');
    process.exit(1);
  }
  console.log('\n✓ Deterministic: identical Dataset Version id across re-runs (INV-7 / T5 hold).');
}

main().then(() => process.exit(0));

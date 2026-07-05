/**
 * run.ts — the pipeline, executed end to end (Stages 0→3), then the demonstration query.
 *
 * "The build IS the Methodology, executed" (technology.md T5). One orchestrator drives EVERY
 * dataset: it resolves a spec by name and runs the same generic Stages 0→3 against it. A data
 * update (Phase 8) is just re-running it.
 *
 *   npm run pipeline                 # rainfall (B01 default — unchanged behaviour)
 *   npm run pipeline -- reservoir    # CWC reservoir storage (B02)
 */
import { acquire } from './stages/00-acquire.ts';
import { parse } from './stages/01-parse.ts';
import { reconcile } from './stages/02-reconcile.ts';
import { mint } from './stages/03-mint.ts';
import { runDemoQuery } from './stages/demo-query.ts';
import { resolveSpec } from './datasets/index.ts';

async function main(): Promise<void> {
  const spec = resolveSpec(process.argv[2]);
  console.log(`═══ Water Security Atlas — pipeline · dataset: ${spec.datasetName} ═══\n`);

  console.log('▶ Stage 0 — acquire (real data.gov.in GODL)');
  const { snapshotPath, manifest } = await acquire(spec);

  console.log('\n▶ Stage 1 — parse & stage (VP1 structural)');
  const { stagingPath } = await parse(spec, snapshotPath, manifest.raw_snapshot_sha256);

  console.log('\n▶ Stage 2 — reconcile & derive (VP2 semantic + provenance)');
  const rec = await reconcile(spec, stagingPath, manifest.raw_snapshot_sha256, manifest);

  console.log('\n▶ Stage 3 — mint immutable Dataset Version (VP3 reproducibility)');
  const { versionDir } = await mint(spec, rec, manifest);

  console.log('\n▶ Demonstration query — the canonical data model, via DuckDB\n');
  await runDemoQuery(spec, versionDir);

  console.log('\n✔ Pipeline complete. Nothing published (publication is gated — INV-8).');
}

main().catch((err) => {
  console.error('\n✗ PIPELINE HALTED:', err instanceof Error ? err.message : err);
  process.exit(1);
});

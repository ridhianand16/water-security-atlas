/**
 * snapshot/demo.ts — read a District Snapshot exactly as a downstream CONSUMER would, then prove that
 * any figure in it traces home to the immutable Dataset Version in one action.
 *
 * This is the validation the brief asks for, made concrete:
 *   - a complete snapshot for one real district, from real government data;
 *   - every value carries its provenance, uncertainty, and vintage;
 *   - the snapshot is regenerable deterministically (proven by run.ts's determinism gate);
 *   - and one figure is walked ALL the way back — snapshot → series citation → the Dataset Version's
 *     observation.parquet + provenance.parquet → the primary Source (IMD) and its raw snapshot.
 *
 * The consumer half of the demo reads ONLY the snapshot JSON (no DuckDB, no raw data). The traceability
 * half then opens the pinned Dataset Version to show the one-action trace resolves to the same fact.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PATHS } from '../lib/canon.ts';
import { Duck } from '../lib/duck.ts';
import { SNAPSHOT_SET_NAME } from './build.ts';
import type { DistrictSnapshot } from './types.ts';

const DEMO_PLACE = 'in-mh-pune';

function latestSetDir(): string {
  const base = join(PATHS.repoRoot, 'data/snapshots', SNAPSHOT_SET_NAME);
  const dirs = readdirSync(base)
    .map((d) => join(base, d))
    .filter((d) => statSync(d).isDirectory())
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (dirs.length === 0) throw new Error(`no snapshot set under ${base} — run the snapshot build first.`);
  return dirs[0]!;
}

export async function runSnapshotDemo(): Promise<void> {
  const setDir = latestSetDir();
  const snap = JSON.parse(readFileSync(join(setDir, `${DEMO_PLACE}.json`), 'utf8')) as DistrictSnapshot;

  // ── The consumer's view — everything from the JSON alone, no raw data ───────────────
  console.log(`District Snapshot — ${snap.district.name} (${snap.district.place_id}), ${snap.district.state}`);
  console.log(`  schema: ${snap.snapshot_schema}`);
  console.log(`  id: ${snap.snapshot_id} · publishable: ${snap.publication.is_publishable} (${snap.publication.block_reason.split(':')[0]})`);
  console.log(`  question: ${snap.question}`);

  console.log('\n  Charter dimension coverage (honest about what is NOT known):');
  for (const d of snap.dimension_coverage) console.log(`    • ${d.dimension.padEnd(22)} ${d.status}`);

  const rain = snap.indicators.find((i) => i.indicator_id === 'rainfall-depth');
  if (!rain) throw new Error('demo expected a rainfall-depth indicator in the snapshot.');
  const monthly = rain.series.find((s) => s.grain === 'monthly');
  if (!monthly) throw new Error('demo expected a monthly rainfall series.');

  console.log(`\n  Indicator: ${rain.name} (${rain.canonical_unit}) — ${rain.series.length} series; class of monthly series: ${monthly.uncertainty_class}`);
  console.log(`  Monthly rainfall (estimated — ${rain.crosswalk?.class_effect ?? 'no crosswalk'}):`);
  console.log('    month     mm       coverage  complete');
  for (const o of monthly.observations) {
    const month = o.reference_period.start.slice(0, 7);
    const cov = o.coverage ? `${o.coverage.days}/${o.coverage.days_possible}` : '—';
    console.log(`    ${month}   ${o.value.toFixed(1).padStart(7)}   ${cov.padStart(6)}    ${o.coverage?.is_complete ? '✓' : '·'}`);
  }
  const cs = monthly.coverage_summary;
  if (cs) console.log(`  coverage summary: ${cs.observed_periods} months, ${cs.complete_periods} complete, mean coverage ${cs.mean_coverage_fraction?.toFixed(2)}`);

  console.log('\n  Regional context (state scale — NOT attributed to this district):');
  console.log(`    ${snap.regional_context.integration.finding}`);
  console.log(`    monitored reservoirs: ${snap.regional_context.monitored_reservoirs.map((r) => r.name).join(', ')}`);
  console.log(`    why not district-attributed: ${snap.regional_context.why_not_district_attributed.split('.')[0]}.`);

  // ── The one-action provenance trace — the same figure, walked home to the Dataset Version ──
  const probe = monthly.observations.find((o) => o.reference_period.start.slice(0, 7) === '2010-08') ?? monthly.observations[0]!;
  console.log(`\n  ── One-action trace of a single figure (${snap.district.name}, ${probe.reference_period.start.slice(0, 7)} rainfall) ──`);
  console.log(`    value in snapshot: ${probe.value} ${monthly.observations[0]!.unit ?? ''}  ·  class: ${probe.uncertainty_class}`);
  console.log(`    citation: ${monthly.provenance.citation_text.split('.')[0]}.`);
  console.log(`    provenance_id: ${probe.provenance_id}  ·  dataset_version: ${monthly.provenance.dataset_version_id}`);

  const dvDir = join(PATHS.datasets, rain.dataset, monthly.provenance.dataset_version_id);
  const duck = await Duck.open();
  const q = (f: string) => join(dvDir, f).replace(/'/g, "''");
  const row = (await duck.all(`
    SELECT o.value, o.unit, o.uncertainty_class,
           array_to_string(p.source_register_ids, ', ') AS sources, p.source_origin,
           array_to_string(p.raw_snapshot_hashes, ', ') AS raw
    FROM read_parquet('${q('observation.parquet')}') o
    JOIN read_parquet('${q('provenance.parquet')}') p USING (observation_id)
    WHERE o.observation_id = '${probe.observation_id.replace(/'/g, "''")}'`))[0] as
    | { value: number; unit: string; uncertainty_class: string; sources: string; source_origin: string; raw: string }
    | undefined;
  await duck.close();

  if (!row) throw new Error(`TRACE FAILED: observation ${probe.observation_id} not found in ${monthly.provenance.dataset_version_id}.`);
  const matches = Math.abs(row.value - probe.value) < 1e-6 && row.uncertainty_class === probe.uncertainty_class;
  console.log(`    → resolved in Dataset Version: value=${row.value} ${row.unit}, class=${row.uncertainty_class}`);
  console.log(`      Source (terminus): ${row.sources} — ${(row.source_origin.split('—')[0] ?? row.source_origin).trim()}`);
  console.log(`      raw snapshot: ${row.raw.slice(0, 12)}…`);
  console.log(`    ${matches ? '✓ the snapshot figure matches its Dataset Version atom exactly (provenance intact).' : '✗ MISMATCH — snapshot figure diverged from its source atom.'}`);
  if (!matches) throw new Error('TRACE FAILED: snapshot figure does not match its Dataset Version atom.');
}

// Allow running the demo standalone: `npm run snapshot:query`.
if (import.meta.url === `file://${process.argv[1]}`) {
  runSnapshotDemo().catch((err) => {
    console.error('\n✗ SNAPSHOT DEMO HALTED:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}

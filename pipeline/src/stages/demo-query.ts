/**
 * demo-query.ts — the query that demonstrates the canonical data model, per dataset.
 *
 * Loads a minted immutable Dataset Version into DuckDB and runs queries that each show one
 * canonical property from data-model.md. The engine is dataset-neutral; the specific queries
 * differ (rainfall shows the estimated-via-crosswalk story; reservoir shows the measured
 * point-reading story), so each dataset has its own demonstration.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PATHS } from '../lib/canon.ts';
import { Duck } from '../lib/duck.ts';
import type { DatasetSpec } from '../lib/spec.ts';

function latestVersionDir(datasetName: string): string {
  const base = join(PATHS.datasets, datasetName);
  const dirs = readdirSync(base)
    .map((d) => join(base, d))
    .filter((d) => statSync(d).isDirectory())
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (dirs.length === 0) throw new Error(`no Dataset Version under ${base} — run the pipeline first.`);
  return dirs[0]!;
}

const hr = (s: string) => `\n── ${s} ${'─'.repeat(Math.max(0, 62 - s.length))}`;

export async function runDemoQuery(spec: DatasetSpec, versionDir?: string): Promise<void> {
  const dir = versionDir ?? latestVersionDir(spec.datasetName);
  if (spec.datasetName === 'reservoir-storage') return reservoirDemo(dir);
  return rainfallDemo(dir);
}

/** B01 — rainfall: the Observation atom, an Indicator Series, two clocks, M7, provenance, gaps. */
async function rainfallDemo(dir: string): Promise<void> {
  const p = (f: string) => join(dir, f).replace(/'/g, "''");
  const duck = await Duck.open();
  await duck.run(`CREATE VIEW observation AS SELECT * FROM read_parquet('${p('observation.parquet')}')`);
  await duck.run(`CREATE VIEW provenance  AS SELECT * FROM read_parquet('${p('provenance.parquet')}')`);
  await duck.run(`CREATE VIEW dim_place   AS SELECT * FROM read_parquet('${p('dim_place.parquet')}')`);
  await duck.run(`CREATE VIEW crosswalk   AS SELECT * FROM read_parquet('${p('crosswalk.parquet')}')`);
  const manifest = JSON.parse(readFileSync(join(dir, 'dataset-version-manifest.json'), 'utf8'));
  console.log(`Dataset Version: ${manifest.dataset}/${manifest.dataset_version_id}  (${manifest.observation_count} observations)`);

  console.log(hr('1. M1 — the Observation is the atom (one number, everything attached)'));
  console.table(await duck.all(`
    SELECT o.place_id, p.name AS district, o.reference_period_type AS period,
           o.reference_period_start AS ref_start, o.value, o.unit,
           o.uncertainty_class AS class, o.coverage_fraction AS coverage
    FROM observation o JOIN dim_place p USING (place_id)
    WHERE o.variable_name='rainfall_depth_monthly' AND p.name='Pune'
    ORDER BY o.reference_period_start LIMIT 1`));

  console.log(hr('2. Indicator Series — rainfall-depth, Pune, across the water year'));
  console.table(await duck.all(`
    SELECT strftime(o.reference_period_start,'%Y-%m') AS month, o.value AS rainfall_mm,
           o.uncertainty_class AS class, o.coverage_days || '/' || o.coverage_days_possible AS coverage, o.is_complete
    FROM observation o JOIN dim_place p USING (place_id)
    WHERE o.variable_name='rainfall_depth_monthly' AND p.name='Pune'
    ORDER BY o.reference_period_start`));

  console.log(hr('3. M5 — two clocks: reference period (what it is about) vs. vintage (when we knew it)'));
  const clocks = await duck.all(`SELECT min(reference_period_start) AS f, max(reference_period_end) AS t FROM observation`);
  console.table([
    { clock: 'reference period (M5 clock 1)', value: `${clocks[0]!.f} .. ${clocks[0]!.t}` },
    { clock: 'vintage / retrieved_at (clock 2)', value: manifest.vintage_retrieved_at },
  ]);

  console.log(hr('4. M3/M7/INV-3 — every figure ESTIMATED after the reallocating crosswalk'));
  console.table(await duck.all(`SELECT uncertainty_class AS class, count(*) AS n FROM observation GROUP BY 1 ORDER BY 1`));
  const measured = Number((await duck.all(`SELECT count(*) AS n FROM observation WHERE uncertainty_class='measured'`))[0]!.n);
  const xwalk = (await duck.all(`SELECT class_effect, reallocates_values FROM crosswalk`))[0];
  console.log(`   INV-3 — observations still 'measured' after reallocation: ${measured}  ${measured === 0 ? '✓ (none)' : '✗'}`);
  console.log(`   Crosswalk: ${xwalk!.class_effect} | reallocates_values=${xwalk!.reallocates_values}`);

  console.log(hr('5. P3 — provenance resolves to the Source (IMD) in one join; aggregator is only a route'));
  console.table(await duck.all(`
    SELECT o.place_id, o.reference_period_start AS ref, o.value,
           array_to_string(pr.source_register_ids, ', ') AS terminates_at, pr.access_route_register_id AS route
    FROM observation o JOIN provenance pr USING (provenance_id)
    WHERE o.variable_name='rainfall_depth_monthly' AND o.place_id='in-mh-pune'
    ORDER BY o.reference_period_start LIMIT 1`));

  console.log(hr('6. N4 — real gaps shown honestly (monthly coverage per district)'));
  console.table(await duck.all(`
    SELECT p.name AS district,
           count(*) FILTER (WHERE o.reference_period_type='month') AS months_with_data,
           count(*) FILTER (WHERE o.reference_period_type='day')   AS days_with_data,
           round(avg(o.coverage_fraction) FILTER (WHERE o.reference_period_type='month'),3) AS avg_month_coverage
    FROM observation o JOIN dim_place p USING (place_id) GROUP BY 1 ORDER BY 1`));

  await duck.close();
  console.log(`\n(Dataset Version is PROVISIONAL — ${manifest.is_publishable ? 'publishable' : 'NOT publishable'}: ${manifest.publication_block_reason})`);
}

/** B02 — reservoir: the measured point atom, a storage trajectory, two clocks, M7-dormant, provenance, gaps. */
async function reservoirDemo(dir: string): Promise<void> {
  const p = (f: string) => join(dir, f).replace(/'/g, "''");
  const duck = await Duck.open();
  await duck.run(`CREATE VIEW observation AS SELECT * FROM read_parquet('${p('observation.parquet')}')`);
  await duck.run(`CREATE VIEW provenance  AS SELECT * FROM read_parquet('${p('provenance.parquet')}')`);
  await duck.run(`CREATE VIEW dim_place   AS SELECT * FROM read_parquet('${p('dim_place.parquet')}')`);
  const manifest = JSON.parse(readFileSync(join(dir, 'dataset-version-manifest.json'), 'utf8'));
  console.log(`Dataset Version: ${manifest.dataset}/${manifest.dataset_version_id}  (${manifest.observation_count} observations)`);

  console.log(hr('1. M1 — the Observation is the atom (a measured storage reading at a POINT)'));
  console.table(await duck.all(`
    SELECT o.place_id, pl.name AS reservoir, pl.level, o.reference_period_type AS period,
           o.reference_period_start AS ref, o.value AS live_storage, o.unit, o.uncertainty_class AS class
    FROM observation o JOIN dim_place pl USING (place_id)
    WHERE pl.place_id='in-cwc-jayakwadi-nath-sagar'
    ORDER BY o.reference_period_start LIMIT 1`));

  console.log(hr('2. Indicator Series — Jayakwadi live storage, monthly snapshots across the water year'));
  console.table(await duck.all(`
    WITH monthly AS (
      SELECT strftime(reference_period_start,'%Y-%m') AS month, reference_period_start AS d, value,
             row_number() OVER (PARTITION BY strftime(reference_period_start,'%Y-%m') ORDER BY reference_period_start DESC) AS rn
      FROM observation WHERE place_id='in-cwc-jayakwadi-nath-sagar')
    SELECT month, d AS month_end_reading, round(value,3) AS live_storage_bcm FROM monthly WHERE rn=1 ORDER BY month`));

  console.log(hr('3. M5 — two clocks: reference period (instant, what it is about) vs. vintage (when we knew it)'));
  const clocks = await duck.all(`SELECT min(reference_period_start) AS f, max(reference_period_end) AS t FROM observation`);
  console.table([
    { clock: 'reference period (M5 clock 1)', value: `${clocks[0]!.f} .. ${clocks[0]!.t}` },
    { clock: 'vintage / retrieved_at (clock 2)', value: manifest.vintage_retrieved_at },
  ]);

  console.log(hr('4. M3/M7 — MEASURED point readings; NO reallocating crosswalk (the counterpoint to rainfall)'));
  console.table(await duck.all(`SELECT uncertainty_class AS class, count(*) AS n FROM observation GROUP BY 1 ORDER BY 1`));
  const nullXwalk = Number((await duck.all(`SELECT count(*) AS n FROM provenance WHERE crosswalk_id IS NULL`))[0]!.n);
  const total = Number((await duck.all(`SELECT count(*) AS n FROM provenance`))[0]!.n);
  console.log(`   M7 dormant — provenance rows with NO crosswalk (crosswalk_id IS NULL): ${nullXwalk}/${total}  ${nullXwalk === total ? '✓ (measured at the point; no reallocation)' : '✗'}`);

  console.log(hr('5. P3 — provenance resolves to the Source (CWC) in one join; aggregator is only a route'));
  console.table(await duck.all(`
    SELECT o.place_id, o.reference_period_start AS ref, round(o.value,3) AS live_storage,
           array_to_string(pr.source_register_ids, ', ') AS terminates_at, pr.access_route_register_id AS route
    FROM observation o JOIN provenance pr USING (provenance_id)
    WHERE o.place_id='in-cwc-jayakwadi-nath-sagar' ORDER BY o.reference_period_start LIMIT 1`));
  const cite = (await duck.all(`SELECT citation_text FROM provenance LIMIT 1`))[0]!.citation_text as string;
  console.log(`   Citation (one-action, reader-facing):\n   "${cite}"`);

  console.log(hr('6. N4 — real gaps shown honestly (reported reservoir-days per reservoir)'));
  console.table(await duck.all(`
    SELECT pl.name AS reservoir, pl.basin, count(*) AS days_reported,
           round(min(o.value),3) AS min_storage_bcm, round(max(o.value),3) AS max_storage_bcm
    FROM observation o JOIN dim_place pl USING (place_id) GROUP BY 1,2 ORDER BY 1`));

  await duck.close();
  console.log(`\n(Dataset Version is PROVISIONAL — ${manifest.is_publishable ? 'publishable' : 'NOT publishable'}: ${manifest.publication_block_reason})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { resolveSpec } = await import('../datasets/index.ts');
  await runDemoQuery(resolveSpec(process.argv[2])).then(() => process.exit(0));
}

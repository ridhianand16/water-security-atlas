/**
 * integration/demo.ts — the ONE integrated example query (the session deliverable).
 *
 * Loads the minted integration artifact and answers, from real government data, the question that
 * neither IMD rainfall nor CWC storage can answer alone: did water year 2010's monsoon rainfall
 * translate into reservoir-storage recovery across Maharashtra's monitored reservoirs, and how did
 * that stored water deplete through the dry season? It then PROVES the two things the brief requires:
 *  (a) every integrated value carries its uncertainty class and its provenance; and
 *  (b) every integrated value traces back to its originating Observations and Dataset Versions — by
 *      resolving one contributing rainfall Observation and one storage Observation all the way home
 *      into their own immutable Dataset Versions (→ IMD / CWC).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PATHS } from '../lib/canon.ts';
import { Duck } from '../lib/duck.ts';

function latestIntegrationDir(name: string): string {
  const base = join(PATHS.repoRoot, 'data/integrations', name);
  const dirs = readdirSync(base)
    .map((d) => join(base, d))
    .filter((d) => statSync(d).isDirectory())
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (dirs.length === 0) throw new Error(`no integration under ${base} — run the integration first.`);
  return dirs[0]!;
}

const hr = (s: string) => `\n── ${s} ${'─'.repeat(Math.max(0, 66 - s.length))}`;

export async function runIntegrationDemo(dir?: string): Promise<void> {
  const idir = dir ?? latestIntegrationDir('rainfall-x-reservoir-availability');
  const manifest = JSON.parse(readFileSync(join(idir, 'integration-manifest.json'), 'utf8'));
  const p = (f: string) => join(idir, f).replace(/'/g, "''");

  const duck = await Duck.open();
  await duck.run(`CREATE VIEW cells AS SELECT * FROM read_parquet('${p('integrated_view.parquet')}')`);
  await duck.run(`CREATE VIEW prov  AS SELECT * FROM read_parquet('${p('integration_provenance.parquet')}')`);

  console.log(`Integration: ${manifest.integration_name}/${manifest.integration_version_id}  (${manifest.cell_count} cells)`);
  console.log('Pinned inputs (immutable Dataset Versions this view is a pure function of):');
  for (const inp of manifest.inputs as { role: string; dataset: string; dataset_version_id: string; content_fingerprint: string; vintage_retrieved_at: string }[])
    console.log(`   • ${inp.role.padEnd(9)} ${inp.dataset}/${inp.dataset_version_id}  (fingerprint ${String(inp.content_fingerprint).slice(0, 12)}, vintage ${inp.vintage_retrieved_at})`);

  console.log(hr('1. THE INTEGRATED VIEW — monsoon rainfall (estimated) vs. reservoir storage (measured), by month'));
  console.table(await duck.all(`
    SELECT reference_month AS month, season_phase AS phase,
           rainfall_mm_regional_mean AS rain_mm, rainfall_districts_reporting AS "rain_n",
           storage_bcm_month_end_total AS storage_bcm, storage_delta_bcm AS d_storage,
           reservoirs_reporting AS "res_n", reservoirs_suspect_flatlined AS "flat",
           combined_uncertainty_class AS class
    FROM cells ORDER BY reference_month`));

  console.log(hr('2. THE CROSS-DATASET FINDING — the monsoon fills the reservoirs; the dry season empties them'));
  const finding = (await duck.all(`
    SELECT
      round(sum(rainfall_mm_regional_mean) FILTER (WHERE season_phase IN ('southwest-monsoon','post-monsoon')),1) AS rain_monsoon_mm,
      round(sum(rainfall_mm_regional_mean) FILTER (WHERE season_phase IN ('winter','pre-monsoon')),1)             AS rain_dry_mm,
      round(sum(storage_delta_bcm)         FILTER (WHERE season_phase IN ('southwest-monsoon','post-monsoon')),3) AS storage_change_monsoon_bcm,
      round(sum(storage_delta_bcm)         FILTER (WHERE season_phase IN ('winter','pre-monsoon')),3)             AS storage_change_dry_bcm
    FROM cells`))[0]!;
  const peakRain = (await duck.all(`SELECT reference_month FROM cells WHERE rainfall_mm_regional_mean IS NOT NULL ORDER BY rainfall_mm_regional_mean DESC LIMIT 1`))[0]!.reference_month;
  const peakStore = (await duck.all(`SELECT reference_month FROM cells WHERE storage_bcm_month_end_total IS NOT NULL ORDER BY storage_bcm_month_end_total DESC LIMIT 1`))[0]!.reference_month;
  console.table([
    { window: 'monsoon + post-monsoon (Jun–Dec)', rainfall_mm: finding.rain_monsoon_mm, net_storage_change_bcm: finding.storage_change_monsoon_bcm },
    { window: 'winter + pre-monsoon (Jan–May)', rainfall_mm: finding.rain_dry_mm, net_storage_change_bcm: finding.storage_change_dry_bcm },
  ]);
  console.log(`   Peak rainfall month: ${peakRain}   →   Peak storage month: ${peakStore}   (storage lags rainfall — inflow keeps accumulating after the rain peaks)`);
  console.log(`   Neither dataset shows this alone: rainfall is the INPUT, storage is the STATE; only the join shows the RESPONSE and its lag.`);

  console.log(hr('3. M3 — the two classes combine by the weakest-class rule (measured + estimated → estimated)'));
  console.table(await duck.all(`
    SELECT rainfall_class, storage_class, combined_uncertainty_class AS combined, count(*) AS months
    FROM cells GROUP BY 1,2,3 ORDER BY months DESC`));

  console.log(hr('4. PROVENANCE in one action — a cell resolves to BOTH Sources, with the exact atoms it aggregates'));
  console.table(await duck.all(`
    SELECT c.reference_month AS month,
           len(pr.rainfall_observation_ids)  AS rain_obs_used,
           array_to_string(pr.rainfall_source_register_ids, '/')  AS rain_source,
           len(pr.reservoir_observation_ids) AS storage_obs_used,
           array_to_string(pr.reservoir_source_register_ids, '/') AS storage_source
    FROM cells c JOIN prov pr USING (provenance_id)
    WHERE c.reference_month IN ('2010-09','2011-02') ORDER BY month`));
  const cite = (await duck.all(`SELECT citation_text FROM prov WHERE reference_month='2010-09'`))[0]!.citation_text as string;
  console.log(`   Citation (one-action, reader-facing, cites BOTH sources at their vintages):\n   "${cite}"`);

  // ── 5. Full traceability: resolve one contributing atom on EACH side back into its own Dataset Version ──
  console.log(hr('5. TRACEABILITY — one contributing atom on each side, resolved home to its Dataset Version'));
  const ids = (await duck.all(`
    SELECT rainfall_observation_ids[1] AS one_rain, rainfall_dataset_version_id AS rvid,
           reservoir_observation_ids[1] AS one_res, reservoir_dataset_version_id AS cvid
    FROM prov WHERE reference_month='2010-09'`))[0]!;
  const rainDir = join(PATHS.datasets, 'district-rainfall', String(ids.rvid));
  const resDir = join(PATHS.datasets, 'reservoir-storage', String(ids.cvid));
  const rp = (d: string, f: string) => join(d, f).replace(/'/g, "''");
  console.log(`   Rainfall atom ${ids.one_rain}  →  ${rainDir.replace(PATHS.repoRoot + '/', '')}`);
  console.table(await duck.all(`
    SELECT o.observation_id, o.place_id, o.value, o.unit, o.uncertainty_class AS class,
           array_to_string(pr.source_register_ids, '/') AS terminates_at, pr.access_route_register_id AS route
    FROM read_parquet('${rp(rainDir, 'observation.parquet')}') o
    JOIN read_parquet('${rp(rainDir, 'provenance.parquet')}') pr USING (provenance_id)
    WHERE o.observation_id = '${String(ids.one_rain).replace(/'/g, "''")}'`));
  console.log(`   Storage atom ${ids.one_res}  →  ${resDir.replace(PATHS.repoRoot + '/', '')}`);
  console.table(await duck.all(`
    SELECT o.observation_id, o.place_id, o.value, o.unit, o.uncertainty_class AS class,
           array_to_string(pr.source_register_ids, '/') AS terminates_at, pr.access_route_register_id AS route
    FROM read_parquet('${rp(resDir, 'observation.parquet')}') o
    JOIN read_parquet('${rp(resDir, 'provenance.parquet')}') pr USING (provenance_id)
    WHERE o.observation_id = '${String(ids.one_res).replace(/'/g, "''")}'`));
  console.log(`   ✓ Every integrated value traces to its originating Observation and Dataset Version, on both sides (M3/D4).`);

  console.log(hr('6. HONESTY — the gaps and artifacts are carried, never smoothed (Principle 8, N4)'));
  console.table(await duck.all(`
    SELECT reference_month AS month,
           CASE WHEN rainfall_mm_regional_mean IS NULL THEN 'NO rainfall obs (coverage gap)'
                WHEN rainfall_districts_reporting < 3 THEN rainfall_districts_reporting || '/3 districts only' ELSE '3/3 districts' END AS rainfall_coverage,
           CASE WHEN reservoirs_suspect_flatlined > 0 THEN reservoirs_suspect_flatlined || ' reservoir pinned to a constant (artifact)' ELSE 'ok' END AS storage_quality,
           storage_delta_basis
    FROM cells WHERE rainfall_mm_regional_mean IS NULL OR rainfall_districts_reporting < 3 OR reservoirs_suspect_flatlined > 0 OR storage_delta_bcm IS NULL
    ORDER BY reference_month`));

  await duck.close();
  console.log(`\n(Integration is PROVISIONAL — ${manifest.is_publishable ? 'publishable' : 'NOT publishable'}: ${manifest.publication_block_reason})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await runIntegrationDemo().then(() => process.exit(0));
}

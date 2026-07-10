/**
 * observatory/availability-view.ts — the Water Security Atlas DOMAIN logic for the first
 * cross-dataset integration, implementing the reusable `IntegrationSpec`.
 *
 * Everything specific to THIS observatory's Availability View lives here and nowhere else: which
 * Datasets to pin (IMD district rainfall × CWC reservoir storage), the smallest-honest temporal
 * join, the water-year semantics, the declared state-scale region, the season framing, the
 * weakest-class combination, the flat-line data-quality flag, the cell/provenance shapes, the
 * reader-facing citation text, the manifest narrative, the stated notes and gaps, and the data
 * dictionary. The engine (`integration/build.ts`) knows none of this — it orchestrates load →
 * integrate → validate → generate → write for ANY spec.
 *
 * The composition is a pure, deterministic function of the two pinned input Dataset Versions: no
 * wall-clock enters a cell or a provenance row (M5 — the vintage lives on the manifest the engine
 * writes). The one rule it obeys (as B03 established): integrate ONLY where the two datasets
 * genuinely share a canonical dimension (here, time), and refuse every join that would fabricate one
 * (the reservoir→district link is deferred — DR-0003; joining it would be a silent spatial lie).
 */
import { writeFileSync } from 'node:fs';
import { CANON_VERSION, DATA_MODEL_VERSION, STACK_VERSION, UNCERTAINTY_CLASSES, type UncertaintyClass } from '../lib/canon.ts';
import { lit, type ColumnDef, type Duck } from '../lib/duck.ts';
import { sha256Text, shortHash } from '../lib/hash.ts';
import type { ComposeContext, ComposeResult, IntegrationSpec } from '../integration/spec.ts';

export const INTEGRATION_NAME = 'rainfall-x-reservoir-availability';
export const INTEGRATION_METHODOLOGY_VERSION = 'wsa-integration-v0.1.0-availability-wy2010';

// ── The declared analytical region (state scale) — the honest shared spatial frame ──────
const REGION = {
  region_id: 'in-mh-monitored-availability-wy2010',
  label: 'Maharashtra — monitored surface-water availability set (WY2010)',
  state: 'Maharashtra',
} as const;

const WATER_YEAR = 2010;
const CALENDAR = 'gregorian-month';
const WATER_YEAR_CALENDAR = 'water-year-jun-may'; // Charter §9

/** The 12 reference months of water year 2010 (Jun 2010 – May 2011), in order. */
const WY_MONTHS = [
  '2010-06', '2010-07', '2010-08', '2010-09', '2010-10', '2010-11',
  '2010-12', '2011-01', '2011-02', '2011-03', '2011-04', '2011-05',
] as const;

/** IMD's standard seasonal calendar — a recognised FRAMING derived from the month, not from data. */
function seasonPhase(month: string): string {
  const mm = Number(month.slice(5, 7));
  if (mm >= 6 && mm <= 9) return 'southwest-monsoon'; // Jun–Sep
  if (mm >= 10 && mm <= 12) return 'post-monsoon'; // Oct–Dec
  if (mm <= 2) return 'winter'; // Jan–Feb
  return 'pre-monsoon'; // Mar–May
}

const monthStart = (m: string) => `${m}-01`;
function monthEnd(m: string): string {
  const [y, mo] = m.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate(); // day 0 of next month = last day of this month
  return `${m}-${String(last).padStart(2, '0')}`;
}

/** Weakest-class rule (M3): the least-certain input bounds the combination. UNCERTAINTY_CLASSES is
 *  ordered measured < estimated < modeled < projected, so "weakest" is the highest index present. */
function weakestClass(classes: UncertaintyClass[]): UncertaintyClass | null {
  if (classes.length === 0) return null;
  return classes.reduce((w, c) => (UNCERTAINTY_CLASSES.indexOf(c) > UNCERTAINTY_CLASSES.indexOf(w) ? c : w));
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const round3 = (n: number) => Math.round(n * 1e3) / 1e3;

/**
 * One integrated cell — the atom of the integrated analytical view. Grain: one DECLARED region ×
 * one water year × one reference month. A *derived, composed* figure (a regional aggregate of the
 * two Indicators), never a claim of a new atomic Observation and never a new global Indicator (DM4).
 * Rainfall (flow, mm) and storage (stock, BCM) are kept as TWO columns, never fused (Principle 8).
 */
type IntegratedCell = {
  region_id: string;
  region_label: string;
  state: string;
  water_year: number;
  reference_month: string;
  reference_period_start: string;
  reference_period_end: string;
  calendar: string;
  water_year_calendar: string;
  season_phase: string;
  rainfall_mm_regional_mean: number | null;
  rainfall_districts_reporting: number;
  rainfall_mean_coverage_fraction: number | null;
  rainfall_all_districts_complete: boolean;
  rainfall_unit: string;
  rainfall_class: UncertaintyClass | null;
  storage_bcm_month_end_total: number | null;
  reservoirs_reporting: number;
  reservoirs_suspect_flatlined: number;
  storage_unit: string;
  storage_class: UncertaintyClass | null;
  storage_delta_bcm: number | null;
  storage_delta_basis: string;
  combined_uncertainty_class: UncertaintyClass | null;
  combined_class_basis: string;
  provenance_id: string;
  rainfall_dataset_version_id: string;
  reservoir_dataset_version_id: string;
  is_publishable: boolean;
};

/** The composed Provenance of one integrated cell — resolves to BOTH sources' Observations + versions. */
type IntegrationProvenance = {
  provenance_id: string;
  region_id: string;
  reference_month: string;
  method: string;
  integration_methodology_version: string;
  rainfall_dataset: string;
  rainfall_dataset_version_id: string;
  rainfall_content_fingerprint: string;
  rainfall_observation_ids: string[];
  rainfall_source_register_ids: string[];
  reservoir_dataset: string;
  reservoir_dataset_version_id: string;
  reservoir_content_fingerprint: string;
  reservoir_observation_ids: string[];
  reservoir_source_register_ids: string[];
  combined_uncertainty_class: UncertaintyClass | null;
  citation_text: string;
  canon_version: string;
  data_model_version: string;
  stack_version: string;
};

// ── The durable Parquet schemas of the (domain-shaped) cells and their provenance ──────────
const CELL_COLS: ColumnDef[] = [
  { name: 'region_id', type: 'VARCHAR', encode: (r) => lit.str(r.region_id as string) },
  { name: 'region_label', type: 'VARCHAR', encode: (r) => lit.str(r.region_label as string) },
  { name: 'state', type: 'VARCHAR', encode: (r) => lit.str(r.state as string) },
  { name: 'water_year', type: 'INTEGER', encode: (r) => lit.int(r.water_year as number) },
  { name: 'reference_month', type: 'VARCHAR', encode: (r) => lit.str(r.reference_month as string) },
  { name: 'reference_period_start', type: 'DATE', encode: (r) => lit.date(r.reference_period_start as string) },
  { name: 'reference_period_end', type: 'DATE', encode: (r) => lit.date(r.reference_period_end as string) },
  { name: 'calendar', type: 'VARCHAR', encode: (r) => lit.str(r.calendar as string) },
  { name: 'water_year_calendar', type: 'VARCHAR', encode: (r) => lit.str(r.water_year_calendar as string) },
  { name: 'season_phase', type: 'VARCHAR', encode: (r) => lit.str(r.season_phase as string) },
  { name: 'rainfall_mm_regional_mean', type: 'DOUBLE', encode: (r) => lit.dbl(r.rainfall_mm_regional_mean as number | null) },
  { name: 'rainfall_districts_reporting', type: 'INTEGER', encode: (r) => lit.int(r.rainfall_districts_reporting as number) },
  { name: 'rainfall_mean_coverage_fraction', type: 'DOUBLE', encode: (r) => lit.dbl(r.rainfall_mean_coverage_fraction as number | null) },
  { name: 'rainfall_all_districts_complete', type: 'BOOLEAN', encode: (r) => lit.bool(r.rainfall_all_districts_complete as boolean) },
  { name: 'rainfall_unit', type: 'VARCHAR', encode: (r) => lit.str(r.rainfall_unit as string) },
  { name: 'rainfall_class', type: 'VARCHAR', encode: (r) => lit.str((r.rainfall_class as string | null) ?? null) },
  { name: 'storage_bcm_month_end_total', type: 'DOUBLE', encode: (r) => lit.dbl(r.storage_bcm_month_end_total as number | null) },
  { name: 'reservoirs_reporting', type: 'INTEGER', encode: (r) => lit.int(r.reservoirs_reporting as number) },
  { name: 'reservoirs_suspect_flatlined', type: 'INTEGER', encode: (r) => lit.int(r.reservoirs_suspect_flatlined as number) },
  { name: 'storage_unit', type: 'VARCHAR', encode: (r) => lit.str(r.storage_unit as string) },
  { name: 'storage_class', type: 'VARCHAR', encode: (r) => lit.str((r.storage_class as string | null) ?? null) },
  { name: 'storage_delta_bcm', type: 'DOUBLE', encode: (r) => lit.dbl(r.storage_delta_bcm as number | null) },
  { name: 'storage_delta_basis', type: 'VARCHAR', encode: (r) => lit.str(r.storage_delta_basis as string) },
  { name: 'combined_uncertainty_class', type: 'VARCHAR', encode: (r) => lit.str((r.combined_uncertainty_class as string | null) ?? null) },
  { name: 'combined_class_basis', type: 'VARCHAR', encode: (r) => lit.str(r.combined_class_basis as string) },
  { name: 'provenance_id', type: 'VARCHAR', encode: (r) => lit.str(r.provenance_id as string) },
  { name: 'rainfall_dataset_version_id', type: 'VARCHAR', encode: (r) => lit.str(r.rainfall_dataset_version_id as string) },
  { name: 'reservoir_dataset_version_id', type: 'VARCHAR', encode: (r) => lit.str(r.reservoir_dataset_version_id as string) },
  { name: 'is_publishable', type: 'BOOLEAN', encode: (r) => lit.bool(r.is_publishable as boolean) },
];

const PROV_COLS: ColumnDef[] = [
  { name: 'provenance_id', type: 'VARCHAR', encode: (r) => lit.str(r.provenance_id as string) },
  { name: 'region_id', type: 'VARCHAR', encode: (r) => lit.str(r.region_id as string) },
  { name: 'reference_month', type: 'VARCHAR', encode: (r) => lit.str(r.reference_month as string) },
  { name: 'method', type: 'VARCHAR', encode: (r) => lit.str(r.method as string) },
  { name: 'integration_methodology_version', type: 'VARCHAR', encode: (r) => lit.str(r.integration_methodology_version as string) },
  { name: 'rainfall_dataset', type: 'VARCHAR', encode: (r) => lit.str(r.rainfall_dataset as string) },
  { name: 'rainfall_dataset_version_id', type: 'VARCHAR', encode: (r) => lit.str(r.rainfall_dataset_version_id as string) },
  { name: 'rainfall_content_fingerprint', type: 'VARCHAR', encode: (r) => lit.str(r.rainfall_content_fingerprint as string) },
  { name: 'rainfall_observation_ids', type: 'VARCHAR[]', encode: (r) => lit.strList(r.rainfall_observation_ids as string[]) },
  { name: 'rainfall_source_register_ids', type: 'VARCHAR[]', encode: (r) => lit.strList(r.rainfall_source_register_ids as string[]) },
  { name: 'reservoir_dataset', type: 'VARCHAR', encode: (r) => lit.str(r.reservoir_dataset as string) },
  { name: 'reservoir_dataset_version_id', type: 'VARCHAR', encode: (r) => lit.str(r.reservoir_dataset_version_id as string) },
  { name: 'reservoir_content_fingerprint', type: 'VARCHAR', encode: (r) => lit.str(r.reservoir_content_fingerprint as string) },
  { name: 'reservoir_observation_ids', type: 'VARCHAR[]', encode: (r) => lit.strList(r.reservoir_observation_ids as string[]) },
  { name: 'reservoir_source_register_ids', type: 'VARCHAR[]', encode: (r) => lit.strList(r.reservoir_source_register_ids as string[]) },
  { name: 'combined_uncertainty_class', type: 'VARCHAR', encode: (r) => lit.str((r.combined_uncertainty_class as string | null) ?? null) },
  { name: 'citation_text', type: 'VARCHAR', encode: (r) => lit.str(r.citation_text as string) },
  { name: 'canon_version', type: 'VARCHAR', encode: (r) => lit.str(r.canon_version as string) },
  { name: 'data_model_version', type: 'VARCHAR', encode: (r) => lit.str(r.data_model_version as string) },
  { name: 'stack_version', type: 'VARCHAR', encode: (r) => lit.str(r.stack_version as string) },
];

// ── integrate: the composition (the integration Methodology, executed) ──────────────────
async function compose(ctx: ComposeContext): Promise<ComposeResult> {
  const rain = ctx.byRole('rainfall');
  const res = ctx.byRole('reservoir');
  const duck = ctx.duck;

  const rainSources = rain.source_register_ids;
  const resSources = res.source_register_ids;

  // ── Rainfall: the district monthly accumulations (the honest coverage-flagged grain) ──
  const rainRows = (await duck.all(`
    SELECT strftime(reference_period_start,'%Y-%m') AS mon, place_id, value AS mm,
           coverage_fraction AS cov, is_complete, uncertainty_class AS cls, observation_id
    FROM ${ctx.obs('rainfall')} WHERE reference_period_type='month'
    ORDER BY mon, place_id`)) as { mon: string; place_id: string; mm: number; cov: number; is_complete: boolean; cls: UncertaintyClass; observation_id: string }[];

  // ── Reservoir: the month-end reading per reservoir (last OBSERVED day of the month) ──
  const resMonthEnd = (await duck.all(`
    WITH me AS (
      SELECT place_id, strftime(reference_period_start,'%Y-%m') AS mon, value AS bcm,
             uncertainty_class AS cls, observation_id,
             row_number() OVER (PARTITION BY place_id, strftime(reference_period_start,'%Y-%m')
                                ORDER BY reference_period_start DESC, observation_id DESC) AS rn
      FROM ${ctx.obs('reservoir')})
    SELECT place_id, mon, bcm, cls, observation_id FROM me WHERE rn=1 ORDER BY mon, place_id`)) as { place_id: string; mon: string; bcm: number; cls: UncertaintyClass; observation_id: string }[];

  // ── Data-quality flag: reservoirs pinned to a single constant value all year (e.g. Ujjani) ──
  const flatRows = (await duck.all(`SELECT place_id FROM ${ctx.obs('reservoir')} GROUP BY 1 HAVING count(DISTINCT value)=1 ORDER BY 1`)) as { place_id: string }[];
  const flatlined = new Set(flatRows.map((r) => r.place_id));

  // ── Group by month (deterministic, in TS so the arrays and rounding are ours) ──────────
  const rainByMonth = new Map<string, typeof rainRows>();
  for (const r of rainRows) {
    let a = rainByMonth.get(r.mon);
    if (!a) rainByMonth.set(r.mon, (a = []));
    a.push(r);
  }
  const resByMonth = new Map<string, typeof resMonthEnd>();
  for (const r of resMonthEnd) {
    let a = resByMonth.get(r.mon);
    if (!a) resByMonth.set(r.mon, (a = []));
    a.push(r);
  }

  const cells: IntegratedCell[] = [];
  const provenance: IntegrationProvenance[] = [];

  const rid = rain.dataset_version_id;
  const cid = res.dataset_version_id;
  const rFinger = rain.content_fingerprint;
  const cFinger = res.content_fingerprint;
  const rVintage = rain.vintage_retrieved_at;
  const cVintage = res.vintage_retrieved_at;

  let prevMonth: { placeIds: string; total: number } | null = null;

  for (const m of WY_MONTHS) {
    const rrows = (rainByMonth.get(m) ?? []).slice().sort((a, b) => a.place_id.localeCompare(b.place_id));
    const crows = (resByMonth.get(m) ?? []).slice().sort((a, b) => a.place_id.localeCompare(b.place_id));

    // rainfall aggregation (mean of district accumulations; varying-n carried)
    const rainMean = rrows.length ? round3(rrows.reduce((s, r) => s + r.mm, 0) / rrows.length) : null;
    const rainCov = rrows.length ? round3(rrows.reduce((s, r) => s + r.cov, 0) / rrows.length) : null;
    const rainClass: UncertaintyClass | null = rrows.length ? rrows[0]!.cls : null;
    const rainAllComplete = rrows.length > 0 && rrows.every((r) => r.is_complete);
    const rainObsIds = rrows.map((r) => r.observation_id).sort();

    // storage aggregation (sum of month-end stocks across the monitored set)
    const storageTotal = crows.length ? round6(crows.reduce((s, r) => s + r.bcm, 0)) : null;
    const storageClass: UncertaintyClass | null = crows.length ? crows[0]!.cls : null;
    const flatCount = crows.filter((r) => flatlined.has(r.place_id)).length;
    const resObsIds = crows.map((r) => r.observation_id).sort();
    const placeIdKey = crows.map((r) => r.place_id).sort().join(',');

    // month-over-month storage delta — honest ONLY across an identical monitored set
    let delta: number | null = null;
    let deltaBasis: string;
    if (storageTotal === null) {
      deltaBasis = 'no reservoir month-end reading this month';
    } else if (prevMonth === null) {
      deltaBasis = 'first month of the water year (no prior month-end to difference)';
    } else if (prevMonth.placeIds !== placeIdKey) {
      deltaBasis = 'monitored reservoir set changed vs. previous month — delta withheld (would confound storage change with set change; Principle 8)';
    } else {
      delta = round6(storageTotal - prevMonth.total);
      deltaBasis = 'sum(month-end live storage) this month − previous month, over an identical monitored set (measured − measured → measured; a flat-lined reservoir contributes 0 to the delta)';
    }
    if (storageTotal !== null) prevMonth = { placeIds: placeIdKey, total: storageTotal };

    const presentClasses = [rainClass, storageClass].filter((c): c is UncertaintyClass => c !== null);
    const combined = weakestClass(presentClasses);

    const provenance_id = shortHash(`intprov|${REGION.region_id}|${m}|${INTEGRATION_METHODOLOGY_VERSION}`, 'ixprov');

    cells.push({
      region_id: REGION.region_id,
      region_label: REGION.label,
      state: REGION.state,
      water_year: WATER_YEAR,
      reference_month: m,
      reference_period_start: monthStart(m),
      reference_period_end: monthEnd(m),
      calendar: CALENDAR,
      water_year_calendar: WATER_YEAR_CALENDAR,
      season_phase: seasonPhase(m),
      rainfall_mm_regional_mean: rainMean,
      rainfall_districts_reporting: rrows.length,
      rainfall_mean_coverage_fraction: rainCov,
      rainfall_all_districts_complete: rainAllComplete,
      rainfall_unit: 'mm',
      rainfall_class: rainClass,
      storage_bcm_month_end_total: storageTotal,
      reservoirs_reporting: crows.length,
      reservoirs_suspect_flatlined: flatCount,
      storage_unit: 'BCM',
      storage_class: storageClass,
      storage_delta_bcm: delta,
      storage_delta_basis: deltaBasis,
      combined_uncertainty_class: combined,
      combined_class_basis:
        presentClasses.length === 2
          ? 'weakest-class rule (data-model.md M3): measured (storage) + estimated (rainfall) → estimated'
          : presentClasses.length === 1
            ? `single series present this month → its own class (${combined})`
            : 'no observation on either side this month',
      provenance_id,
      rainfall_dataset_version_id: rid,
      reservoir_dataset_version_id: cid,
      is_publishable: false,
    });

    provenance.push({
      provenance_id,
      region_id: REGION.region_id,
      reference_month: m,
      method:
        'Align by (water year, month) on the water-year-jun-may frame; rainfall = mean of district ' +
        'monthly accumulations (estimated); storage = sum of reservoir month-end live storage (measured); ' +
        'kept as two series (never fused). Region is declared at the state scale — NOT a per-place join.',
      integration_methodology_version: INTEGRATION_METHODOLOGY_VERSION,
      rainfall_dataset: 'district-rainfall',
      rainfall_dataset_version_id: rid,
      rainfall_content_fingerprint: rFinger,
      rainfall_observation_ids: rainObsIds,
      rainfall_source_register_ids: rainSources,
      reservoir_dataset: 'reservoir-storage',
      reservoir_dataset_version_id: cid,
      reservoir_content_fingerprint: cFinger,
      reservoir_observation_ids: resObsIds,
      reservoir_source_register_ids: resSources,
      combined_uncertainty_class: combined,
      citation_text:
        `Water Security Atlas — integrated Availability view (rainfall × reservoir storage), ` +
        `${REGION.label}, water year ${WATER_YEAR}, ${m}. ` +
        `Rainfall: IMD (${rainSources.join('/')}), ESTIMATED, Dataset Version ${rid} (vintage ${rVintage}). ` +
        `Storage: CWC (${resSources.join('/')}), MEASURED, Dataset Version ${cid} (vintage ${cVintage}). ` +
        `Combined class ${combined ?? 'n/a'} by weakest-class rule (data-model.md M3). ` +
        `Co-located comparison at the state scale — NOT a reservoir-to-district attribution (deferred, DR-0003). ` +
        `PROVISIONAL — NOT FOR PUBLICATION (both source datasets are publication-blocked; INV-8).`,
      canon_version: CANON_VERSION,
      data_model_version: DATA_MODEL_VERSION,
      stack_version: STACK_VERSION,
    });
  }

  const monthsWithBoth = cells.filter((c) => c.rainfall_class && c.storage_class).length;
  const notes = [
    `Joined ${cells.length} months of water year ${WATER_YEAR} on (water_year, month); ${monthsWithBoth} months carry BOTH a rainfall and a storage figure.`,
    `Spatial frame is ONE declared region at the state scale (${REGION.state}); no per-place join — the datasets share no Place and reservoir→district is deferred (DR-0003).`,
    `Rainfall is the mean of district monthly accumulations; districts_reporting varies with coverage (e.g. Feb 2011 has none) and is carried on every cell, never imputed (N4).`,
    `Storage total is the sum across the monitored set (${cells[0]?.reservoirs_reporting ?? '?'}–3 reservoirs) — NOT Maharashtra's universe (Principle 8); ${flatlined.size} reservoir(s) are pinned to a single constant value all year and flagged (reservoirs_suspect_flatlined).`,
    `Storage delta is withheld where the monitored set changed month-to-month (never confounds storage change with set change).`,
    `Classes are combined by the weakest-class rule (M3): any month reading both sides is 'estimated' (bounded by rainfall). The two series are never fused into one number (no false unit; Principle 8).`,
    `Nothing here mints a new atomic Observation or coins a new global Indicator: these are derived composed figures over the two Datasets, with provenance to both (data-model.md DM4).`,
  ];

  const knownGaps = {
    spatialFrameIsRegional:
      'The comparison is co-located within Maharashtra at the STATE scale, not a reservoir-to-district hydrological attribution. That spatial join is deferred to GIS (DR-0003, reservoirToDistrictDeferred); performing it would itself fire M7 (measured → estimated). A basin-level pairing (Godavari/Krishna) would need a sourced district→basin crosswalk, which does not exist yet.',
    rainfallVaryingCoverage:
      'The regional rainfall mean is over the districts that reported a monthly accumulation, which varies by month (coverage gaps); a low monthly figure can reflect low coverage, not low rain. Coverage is carried on every cell; no month is imputed.',
    reservoirFlatlineArtifact:
      'At least one reservoir (Ujjani / Bhima) reports a constant value every day of the year (its FRL capacity) — almost certainly a source artifact. It is flagged (reservoirs_suspect_flatlined), inflates the storage TOTAL by a constant, and contributes 0 to the month-over-month DELTA (which is why the delta is the more robust signal).',
    monitoredSetNotUniverse:
      "Three monitored reservoirs are not all of Maharashtra's surface storage; the total is of the monitored set only (the CWC monitored set also grows across editions — DR-0003).",
    publicationBlocked:
      'Both source Dataset Versions are publication-blocked (INV-8: DR-0003 unsigned; per-resource GODL label unconfirmed). The integration inherits the block — it builds and reconciles only.',
    derivedNotAtomic:
      'Integrated cells are DERIVED composed figures (regional aggregates of two Indicators), not new atomic Observations, and coin no new global Indicator. Publishing them as first-class would require regional Indicators defined at the centre first (data-model.md DM4) and the Studio change proposed in decisions/0004.',
  };

  return { cells: cells as unknown as Record<string, unknown>[], provenance: provenance as unknown as Record<string, unknown>[], notes, knownGaps };
}

// ── validate: the domain hooks the shared gates call ────────────────────────────────────
function cellClasses(cell: Record<string, unknown>): { present: UncertaintyClass[]; combined: UncertaintyClass | null } {
  const c = cell as unknown as IntegratedCell;
  const present = [c.rainfall_class, c.storage_class].filter((x): x is UncertaintyClass => x != null);
  return { present, combined: c.combined_uncertainty_class };
}

function vpExtra(_cells: Record<string, unknown>[], provenance: Record<string, unknown>[]): void {
  for (const row of provenance) {
    const p = row as unknown as IntegrationProvenance;
    // every integrated value must trace to BOTH sources — data we cannot cite we do not use (INV-2 analogue)
    if (p.rainfall_source_register_ids.length === 0 || p.reservoir_source_register_ids.length === 0)
      throw new Error(`VP FAILED: provenance ${p.provenance_id} does not resolve to a Source on both sides.`);
  }
}

async function verifyRoundTrip(duck: Duck, cellsParquetPath: string, cells: Record<string, unknown>[]): Promise<void> {
  const digest = (rows: { m: string; r: string; s: string; d: string; c: string }[]) =>
    sha256Text(rows.map((x) => `${x.m}|${x.r}|${x.s}|${x.d}|${x.c}`).join('\n'));
  const inMem = digest(
    (cells as unknown as IntegratedCell[]).map((c) => ({
      m: c.reference_month,
      r: c.rainfall_mm_regional_mean === null ? 'NA' : c.rainfall_mm_regional_mean.toFixed(6),
      s: c.storage_bcm_month_end_total === null ? 'NA' : c.storage_bcm_month_end_total.toFixed(6),
      d: c.storage_delta_bcm === null ? 'NA' : c.storage_delta_bcm.toFixed(6),
      c: c.combined_uncertainty_class ?? 'NA',
    }))
  );
  const readBack = (await duck.all(
    `SELECT reference_month AS m,
            coalesce(printf('%.6f', rainfall_mm_regional_mean),'NA') AS r,
            coalesce(printf('%.6f', storage_bcm_month_end_total),'NA') AS s,
            coalesce(printf('%.6f', storage_delta_bcm),'NA') AS d,
            coalesce(combined_uncertainty_class,'NA') AS c
     FROM read_parquet('${cellsParquetPath.replace(/'/g, "''")}')
     ORDER BY reference_month`
  )) as { m: string; r: string; s: string; d: string; c: string }[];
  if (inMem !== digest(readBack)) throw new Error('VP FAILED (INV-7): integrated cells did not round-trip through Parquet deterministically.');
}

// ── generate/write: the domain narrative + the data dictionary ──────────────────────────
function writeDataDictionary(dir: string, versionId: string, cells: Record<string, unknown>[]): void {
  const cs = cells as unknown as IntegratedCell[];
  const both = cs.filter((c) => c.rainfall_class && c.storage_class).length;
  const md = `# Data dictionary — ${INTEGRATION_NAME} / ${versionId}

**Immutable integrated analytical view.** ${cs.length} cells (one per region × water-year month);
${both} months carry both a rainfall and a storage figure. This is a **derived composition over two
immutable Dataset Versions** (\`district-rainfall\` × \`reservoir-storage\`), not a new atomic Observation
set and not a new global Indicator. **PROVISIONAL — not for publication** (both inputs are INV-8 blocked).

## The question this answers (that neither dataset answers alone)
*In water year 2010, did the monsoon's rainfall translate into reservoir-storage recovery across
Maharashtra's monitored reservoirs — and how did that stored water deplete through the dry season?*
Rainfall alone shows the input; storage alone shows the state; only the join shows the response and its lag.

## Files
| File | Entity | Grain |
|---|---|---|
| \`integrated_view.parquet\` | Integrated cell (derived) | one row per (region × water-year month) |
| \`integration_provenance.parquet\` | Composed Provenance | one row per cell (1:1) → both Dataset Versions' Observation ids |
| \`integration-manifest.json\` | Integration version | pinned inputs (id+fingerprint+vintage), strategy, gaps |

## The join
- **key:** (water_year, reference month) on \`water-year-jun-may\` — a TEMPORAL join.
- **spatial frame:** one declared region at the STATE scale — *not* a reservoir→district join (deferred, DR-0003).
- **rainfall:** \`rainfall_mm_regional_mean\` = mean of district monthly accumulations (**estimated**); \`rainfall_districts_reporting\` and \`rainfall_mean_coverage_fraction\` carried (varying-n surfaced, never imputed).
- **storage:** \`storage_bcm_month_end_total\` = sum of month-end live storage across the monitored set (**measured**); \`reservoirs_suspect_flatlined\` flags pinned-constant series (e.g. Ujjani).
- **signal:** \`storage_delta_bcm\` = month-over-month change over an identical monitored set (measured − measured → measured; immune to a flat-lined reservoir); withheld when the set changes.
- **class:** \`combined_uncertainty_class\` = weakest of the two present classes (M3) — any month with both is *estimated*.

## Traceability (every integrated value → its atoms)
\`integrated_view.provenance_id\` → \`integration_provenance\` → \`{rainfall,reservoir}_observation_ids\` +
\`{rainfall,reservoir}_dataset_version_id\`. Each observation_id resolves inside its own Dataset Version's
\`observation.parquet\`/\`provenance.parquet\` to its Source (IMD / CWC) and raw snapshot. Provenance is carried
forward, never stripped (M3/D4).
`;
  writeFileSync(`${dir}/data-dictionary.md`, md);
}

/** The Water Security Atlas Availability View — the observatory's one integration, as an IntegrationSpec. */
export const availabilityView: IntegrationSpec = {
  integrationName: INTEGRATION_NAME,
  integrationMethodologyVersion: INTEGRATION_METHODOLOGY_VERSION,
  inputs: [
    { role: 'rainfall', dataset: 'district-rainfall' },
    { role: 'reservoir', dataset: 'reservoir-storage' },
  ],
  cellColumns: CELL_COLS,
  provenanceColumns: PROV_COLS,
  compose,
  cellClasses,
  vpExtra,
  verifyRoundTrip,
  manifest: {
    join_strategy:
      'Temporal join on (water_year, reference month) over the water-year-jun-may frame; ONE declared ' +
      'region at the state scale (no per-place join — reservoir→district deferred, DR-0003). Rainfall = ' +
      'mean of district monthly accumulations (estimated); storage = sum of reservoir month-end live ' +
      'storage (measured); two series kept side by side (never fused).',
    uncertainty_rule: 'weakest-class (data-model.md M3): any month reading both sides is estimated (bounded by rainfall).',
    spatial_frame: 'declared region, state scale; NOT a hydrological attribution — see known_gaps.spatialFrameIsRegional',
    publication_block_reason:
      'Inherited from both inputs (INV-8): DR-0003 unsigned; per-resource GODL labels unconfirmed. Integration builds & reconciles only.',
  },
  writeDataDictionary,
};

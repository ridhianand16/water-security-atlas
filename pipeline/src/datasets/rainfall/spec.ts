/**
 * datasets/rainfall/spec.ts — the IMD district-rainfall dataset (B01), as a DatasetSpec.
 *
 * This is the SAME pipeline B01 shipped, refactored to sit on the shared engine (`lib/`,
 * `stages/`) without changing a single derived value. Everything here is genuinely IMD-specific
 * — the data.gov.in resource, the field mapping, the district Places, the grid→district areal
 * average that fires M7, the daily/monthly derivation, the citation. Everything generic moved to
 * the engine. The proof that nothing broke: `npm run verify -- rainfall` still mints the exact
 * Dataset Version id B01 minted, `v1-f64b25f21278` (INV-7).
 *
 * Sources & scope trace to DR-0003 (rainfall → IMD) and the Source Register (WSA-S-04/05/22).
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { UncertaintyClass } from '../../lib/canon.ts';
import { lit, type ColumnDef, type Duck } from '../../lib/duck.ts';
import { numOrNull } from '../../lib/datagovin.ts';
import { shortHash } from '../../lib/hash.ts';
import type {
  AcquisitionPlan,
  DatasetSpec,
  DeriveContext,
  DeriveResult,
  DimTable,
} from '../../lib/spec.ts';
import type { Crosswalk, Observation, ObservationCore } from '../../lib/types.ts';

// ── Declared source of truth for rainfall (DR-0003; Source Register WSA-S-04/05/22) ──
const SOURCE = {
  sourceRegisterId: 'WSA-S-04',
  companionRegisterId: 'WSA-S-05',
  accessRouteRegisterId: 'WSA-S-22',
  origin:
    'India Meteorological Department (IMD) — district-wise daily rainfall from the ' +
    'IMD GRID MODEL (0.25° gridded product areally-averaged to districts; Pai et al., 2014)',
  agencyLabelInData: 'IMD GRID MODEL',
  districtClass: 'estimated' as UncertaintyClass, // M7: areal average of a gridded measurement
} as const;

const RESOURCE_ID = 'a6007b2f-eed3-4a68-a321-d2d563d52bb2'; // "Rainfall" (agency: IMD GRID MODEL)
const PAGE_LIMIT = 1000;
const METHODOLOGY_VERSION = 'wsa-methodology-v0.1.0-slice1';
const DATASET_NAME = 'district-rainfall';

// ── This slice's declared spatial + temporal scope (smallest viable; build-pipeline.md §0) ──
const SLICE = {
  state: 'Maharashtra',
  districts: ['Pune', 'Nashik', 'Nagpur'] as const,
  years: [2010, 2011] as const, // water year 2010 = Jun 2010 – May 2011, pulled then windowed
  waterYear: 2010,
  windowStart: '2010-06-01',
  windowEnd: '2011-05-31',
} as const;

// ── The global Indicator this slice realizes (data-model.md, Indicator; Reference plane) ──
const RAINFALL_INDICATOR = {
  indicator_id: 'rainfall-depth',
  name: 'Rainfall depth',
  definition:
    'Total liquid-equivalent precipitation depth accumulated over a reference period for a place.',
  canonical_unit: 'mm',
  uncertainty_semantics:
    'measured at a gauge/grid cell; estimated when spatially reallocated onto an ' +
    'administrative unit via a value-reallocating crosswalk (data-model.md M7).',
  version: 'v1',
} as const;

const VARIABLE_DAILY = 'rainfall_depth_daily';
const VARIABLE_MONTHLY = 'rainfall_depth_monthly';

// ── District Places (data-model.md, Place @ IDENTITY grain; geometry deferred — spine undeclared) ──
const ADMIN_SYSTEM = 'imd-gridmodel-district-names';
const BOUNDARY_VINTAGE = 'UNDECLARED-spine';
type DPlace = { place_id: string; level: string; name: string; state: string; source_name: string; admin_system: string; boundary_vintage: string };
const PLACES: DPlace[] = [
  { place_id: 'in-mh-pune', level: 'admin-2', name: 'Pune', state: 'Maharashtra', source_name: 'Pune', admin_system: ADMIN_SYSTEM, boundary_vintage: BOUNDARY_VINTAGE },
  { place_id: 'in-mh-nashik', level: 'admin-2', name: 'Nashik', state: 'Maharashtra', source_name: 'Nashik', admin_system: ADMIN_SYSTEM, boundary_vintage: BOUNDARY_VINTAGE },
  { place_id: 'in-mh-nagpur', level: 'admin-2', name: 'Nagpur', state: 'Maharashtra', source_name: 'Nagpur', admin_system: ADMIN_SYSTEM, boundary_vintage: BOUNDARY_VINTAGE },
];
const BY_SOURCE_NAME = new Map(PLACES.map((p) => [`${p.state}|${p.source_name}`, p]));

const SLICE_GAPS = {
  boundarySpineUndeclared:
    'District GEOMETRY is deferred. The analytical spine (district boundary source of truth) is ' +
    'NOT declared — a GIS + Director one-way door (Charter §10; Source Register §11E "No source ' +
    'here declares the spine"; IA OWD-4). Districts here carry real IMD identity (name + level) ' +
    'but NO polygon; Survey of India (WSA-S-03) is the authoritative geometry candidate.',
  identityCrosswalkGap:
    'Districts are identified by the IMD GRID MODEL name string, not by LGD/Census codes. The ' +
    'IMD-name ↔ LGD ↔ Census code crosswalk (Source Register §11E) is a GIS deliverable, not done. ' +
    'Canonical place_ids here are provisional.',
  publicationBlocked:
    'DR-0003 is Proposed, not signed; the per-resource GODL license label is unconfirmed (portal ' +
    '403). Publication of any derived figure is BLOCKED (INV-8). This pipeline builds & reconciles ' +
    'only — it does not publish.',
  coverageSparse:
    'The source has real gaps (many days report avg_rainfall = "NA") and duplicate rows per ' +
    '(district,date). Gaps are shown as gaps, never interpolated (N4); duplicates are collapsed ' +
    'with a stated rule and any value conflict is flagged, never silently averaged (roles.md).',
  annualTotalDeferred:
    'No single water-year TOTAL is emitted: coverage is too sparse to sum honestly into an annual ' +
    'figure. Daily and monthly (coverage-flagged) grains are emitted; the annual water-year total ' +
    'is deferred until coverage supports it.',
} as const;

/** The declared Crosswalk (data-model.md, Crosswalk) — the reallocation that degrades class (M7). */
function buildCrosswalk(): Crosswalk {
  return {
    crosswalk_id: shortHash('imd-0.25grid|india-district-admin2|areal-average', 'xwalk'),
    from_system: 'imd-0.25deg-grid',
    to_system: 'india-district (admin-2)',
    method: 'areal average of grid cells within the district (IMD GRID MODEL)',
    weight_basis: 'area (performed upstream by the IMD GRID MODEL, from the 0.25° grid)',
    reallocates_values: true,
    class_effect: 'measured -> estimated (data-model.md M7)',
    performed_by:
      'UPSTREAM (IMD GRID MODEL). This pipeline ingests the district areal average and records the reclass; ' +
      'it performs no in-pipeline grid→district join (no district geometry yet — spine undeclared).',
    boundary_vintage: 'UNDECLARED-spine (district geometry deferred)',
    error_note:
      'Areal-average error not quantified by the source. District polygon vintage undeclared; INV-6 not ' +
      'violated because no in-pipeline cross-vintage spatial join is performed (the reallocation is upstream).',
  };
}

// Deterministic citation: references the content-addressed snapshot (stable), NOT the wall-clock vintage.
function citation(sha: string): string {
  return (
    `India Meteorological Department (IMD) — district rainfall from the IMD GRID MODEL ` +
    `(0.25° Long Period Daily Gridded Rainfall; Pai et al., 2014). ` +
    `Accessed via data.gov.in (GODL-India), resource ${SOURCE.sourceRegisterId}; ` +
    `raw snapshot ${sha.slice(0, 12)} (vintage recorded on the Dataset Version manifest). ` +
    `Uncertainty: ESTIMATED (district areal average, data-model.md M7). ` +
    `PROVISIONAL — NOT FOR PUBLICATION (DR-0003 unsigned; GODL label unconfirmed).`
  );
}

export const rainfallSpec: DatasetSpec = {
  datasetName: DATASET_NAME,
  sourceSlug: 'imd-rainfall-godl',
  methodologyVersion: METHODOLOGY_VERSION,

  // ── Stage 0 ──────────────────────────────────────────────────────────────────
  acquisitionPlan(): AcquisitionPlan {
    const tasks = [];
    for (const district of SLICE.districts) {
      for (const year of SLICE.years) {
        tasks.push({
          resourceId: RESOURCE_ID,
          filters: { 'filters[_state_]': SLICE.state, 'filters[district]': district, 'filters[year]': String(year) },
          label: `${district} ${year}`,
        });
      }
    }
    return {
      tasks,
      pageLimit: PAGE_LIMIT,
      scope: { state: SLICE.state, districts: [...SLICE.districts], years: [...SLICE.years] },
      manifest: {
        source_register_id: SOURCE.sourceRegisterId,
        access_route_register_id: SOURCE.accessRouteRegisterId,
        origin: SOURCE.origin,
        agency_label_in_data: SOURCE.agencyLabelInData,
        resource_ids: [RESOURCE_ID],
        license_as_observed:
          'GODL-India (access route data.gov.in). Per-resource GODL label UNCONFIRMED (portal 403). ' +
          'INV-8: blocks PUBLICATION, not build.',
        format: 'application/json (data.gov.in datastore) → captured as NDJSON, field values unaltered',
        notes: [
          'Provenance terminates at IMD (WSA-S-04/05); data.gov.in (WSA-S-22) is the access route, not the terminus.',
          'Duplicates preserved here (source truth); deduped in Stage 2 with stated reasoning.',
          'The API key is redacted from all recorded URLs and is never stored in any artifact.',
        ],
      },
    };
  },

  // ── Stage 1 ──────────────────────────────────────────────────────────────────
  stagingTable: 'staging_rainfall',
  stagingFilePrefix: 'rainfall',
  stagingColumns: [
    { name: 'state', type: 'VARCHAR', encode: (r) => lit.str(r.state as string) },
    { name: 'district_source_name', type: 'VARCHAR', encode: (r) => lit.str(r.district_source_name as string) },
    { name: 'obs_date', type: 'DATE', encode: (r) => lit.date(r.obs_date as string) },
    { name: 'year', type: 'INTEGER', encode: (r) => lit.int(r.year as number) },
    { name: 'avg_rainfall_mm', type: 'DOUBLE', encode: (r) => lit.dbl(r.avg_rainfall_mm as number | null) },
    { name: 'agency_name', type: 'VARCHAR', encode: (r) => lit.str(r.agency_name as string) },
    { name: 'raw_snapshot_sha256', type: 'VARCHAR', encode: (r) => lit.str(r.raw_snapshot_sha256 as string) },
    { name: 'source_register_id', type: 'VARCHAR', encode: (r) => lit.str(r.source_register_id as string) },
  ] as ColumnDef[],

  mapRow(rec, snapshotSha) {
    return {
      state: String(rec['_state_'] ?? ''),
      district_source_name: String(rec['district'] ?? ''),
      obs_date: String(rec['date'] ?? '').slice(0, 10), // strip ingestion-time (M5: keep the day)
      year: Number(rec['year']),
      avg_rainfall_mm: numOrNull(rec['avg_rainfall']), // "NA" → null (a GAP, not a zero — N4)
      agency_name: String(rec['agency_name'] ?? ''),
      raw_snapshot_sha256: snapshotSha,
      source_register_id: SOURCE.sourceRegisterId,
    };
  },

  vp1(row, i) {
    const problems: string[] = [];
    const state = row.state as string;
    const district = row.district_source_name as string;
    const obs_date = row.obs_date as string;
    const year = row.year as number;
    const value = row.avg_rainfall_mm as number | null;
    if (!state || !district) problems.push(`row ${i}: missing state/district`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(obs_date)) problems.push(`row ${i}: bad date "${obs_date}"`);
    if (!Number.isInteger(year)) problems.push(`row ${i}: bad year "${year}"`);
    if (value !== null && value < 0) problems.push(`row ${i}: negative rainfall ${value}`);
    if (state !== SLICE.state) problems.push(`row ${i}: state "${state}" outside slice`);
    if (!SLICE.districts.includes(district as (typeof SLICE.districts)[number]))
      problems.push(`row ${i}: district "${district}" outside slice`);
    return problems;
  },

  // ── Stage 2 — derivation (the daily dedup + monthly accumulation, exactly as B01) ──
  async derive({ duck, stagingPath, snapshotSha }: DeriveContext): Promise<DeriveResult> {
    const staged = stagingPath.replace(/'/g, "''");
    const win = `SELECT * FROM read_parquet('${staged}') WHERE obs_date BETWEEN DATE '${SLICE.windowStart}' AND DATE '${SLICE.windowEnd}'`;

    // VP2 pre-check: no duplicate (district,date) carries CONFLICTING values (never averaged).
    const conflicts = await duck.all(`
      WITH win AS (${win})
      SELECT district_source_name, strftime(obs_date,'%Y-%m-%d') AS d, COUNT(DISTINCT avg_rainfall_mm) AS ndv
      FROM win WHERE avg_rainfall_mm IS NOT NULL
      GROUP BY 1,2 HAVING COUNT(DISTINCT avg_rainfall_mm) > 1
      ORDER BY 1,2`);
    if (conflicts.length > 0)
      throw new Error(
        `VP2 FAILED: ${conflicts.length} (district,date) groups have CONFLICTING duplicate values. ` +
          `Reconciliation requires stated reasoning — never a silent average (roles.md). First: ${JSON.stringify(conflicts[0])}`
      );

    const naRes = await duck.all(`WITH win AS (${win}) SELECT COUNT(*) AS na_rows FROM win WHERE avg_rainfall_mm IS NULL`);
    const na_rows = Number((naRes[0]?.na_rows as number | undefined) ?? 0);
    const valRes = await duck.all(`WITH win AS (${win}) SELECT COUNT(*) AS value_rows FROM win WHERE avg_rainfall_mm IS NOT NULL`);
    const value_rows = Number((valRes[0]?.value_rows as number | undefined) ?? 0);

    const daily = (await duck.all(`
      WITH win AS (${win})
      SELECT district_source_name AS district, strftime(obs_date,'%Y-%m-%d') AS d,
             any_value(avg_rainfall_mm) AS val, COUNT(*) AS nrows
      FROM win WHERE avg_rainfall_mm IS NOT NULL
      GROUP BY 1,2 ORDER BY 1,2`)) as { district: string; d: string; val: number; nrows: number }[];
    const distinctDailyDays = daily.length;
    const duplicateRowsCollapsed = value_rows - distinctDailyDays;

    const monthly = (await duck.all(`
      WITH win AS (${win}),
      daily AS (
        SELECT district_source_name AS district, obs_date, any_value(avg_rainfall_mm) AS val
        FROM win WHERE avg_rainfall_mm IS NOT NULL GROUP BY 1,2
      )
      SELECT district, strftime(date_trunc('month',obs_date),'%Y-%m-%d') AS month_start,
             strftime(last_day(obs_date),'%Y-%m-%d') AS month_end,
             day(last_day(obs_date)) AS days_in_month,
             COUNT(*) AS coverage_days, sum(val) AS value
      FROM daily GROUP BY 1,2,3,4 ORDER BY 1,2`)) as {
      district: string; month_start: string; month_end: string; days_in_month: number; coverage_days: number; value: number;
    }[];

    const ESTIMATED = SOURCE.districtClass;
    const basis = 'district areal average of a gridded measurement (IMD GRID MODEL) — value-reallocating crosswalk, M7';
    const sot = `${SOURCE.sourceRegisterId} (IMD GRID MODEL, via data.gov.in GODL) [PROVISIONAL — publication blocked]`;
    const emissions: { core: ObservationCore; method: string }[] = [];

    for (const r of daily) {
      const place = BY_SOURCE_NAME.get(`${SLICE.state}|${r.district}`);
      if (!place) continue;
      emissions.push({
        core: {
          dataset: DATASET_NAME, variable_name: VARIABLE_DAILY, indicator_id: RAINFALL_INDICATOR.indicator_id,
          place_id: place.place_id, place_level: place.level, boundary_vintage: place.boundary_vintage,
          reference_period_type: 'day', reference_period_start: r.d, reference_period_end: r.d, calendar: 'gregorian-day',
          value: Math.round(r.val * 1e6) / 1e6, unit: RAINFALL_INDICATOR.canonical_unit,
          uncertainty_class: ESTIMATED, uncertainty_basis: basis,
          coverage_days: 1, coverage_days_possible: 1, coverage_fraction: 1, is_complete: true,
          source_of_truth: sot, water_year: SLICE.waterYear,
        },
        method:
          r.nrows > 1
            ? `ingest district areal-average (IMD GRID MODEL); collapsed ${r.nrows} identical duplicate rows`
            : 'ingest district areal-average (IMD GRID MODEL)',
      });
    }

    for (const m of monthly) {
      const place = BY_SOURCE_NAME.get(`${SLICE.state}|${m.district}`);
      if (!place) continue;
      emissions.push({
        core: {
          dataset: DATASET_NAME, variable_name: VARIABLE_MONTHLY, indicator_id: RAINFALL_INDICATOR.indicator_id,
          place_id: place.place_id, place_level: place.level, boundary_vintage: place.boundary_vintage,
          reference_period_type: 'month', reference_period_start: m.month_start, reference_period_end: m.month_end,
          calendar: 'gregorian-month', value: Math.round(m.value * 1e6) / 1e6, unit: RAINFALL_INDICATOR.canonical_unit,
          uncertainty_class: ESTIMATED,
          uncertainty_basis: basis + '; monthly = sum over OBSERVED days (coverage-flagged, incomplete not extrapolated)',
          coverage_days: m.coverage_days, coverage_days_possible: m.days_in_month,
          coverage_fraction: Math.round((m.coverage_days / m.days_in_month) * 1000) / 1000,
          is_complete: m.coverage_days === m.days_in_month, source_of_truth: sot, water_year: SLICE.waterYear,
        },
        method: `sum of daily district areal-averages over ${m.coverage_days}/${m.days_in_month} observed days`,
      });
    }

    const crosswalk = buildCrosswalk();
    const reconciliationNotes = [
      `Windowed to water year ${SLICE.waterYear} [${SLICE.windowStart}..${SLICE.windowEnd}].`,
      `Dropped ${na_rows} NA rows as GAPS (not zeros; N4).`,
      `Collapsed ${duplicateRowsCollapsed} duplicate rows across ${distinctDailyDays} distinct (district,day) values; ` +
        `0 value conflicts observed — any conflict would halt the build (VP2), never a silent average.`,
      `All ${emissions.length} observations classed ESTIMATED (M7): a gridded measurement areally averaged to a district.`,
      `Monthly figures are sums over OBSERVED days with explicit coverage; incomplete months are flagged, not extrapolated.`,
    ];

    return {
      emissions,
      provenanceTemplate: {
        methodology_version: METHODOLOGY_VERSION,
        crosswalk_id: crosswalk.crosswalk_id,
        raw_snapshot_hashes: [snapshotSha],
        source_register_ids: [SOURCE.sourceRegisterId, SOURCE.companionRegisterId],
        access_route_register_id: SOURCE.accessRouteRegisterId,
        source_origin: SOURCE.origin,
        citation_text: citation(snapshotSha),
      },
      crosswalk,
      reconciliationNotes,
    };
  },

  // ── Stage 3 — reference plane + dims ─────────────────────────────────────────
  dims(): DimTable[] {
    return [
      {
        table: 'dim_indicator',
        file: 'dim_indicator.parquet',
        columns: [
          { name: 'indicator_id', type: 'VARCHAR', encode: (r) => lit.str(r.indicator_id as string) },
          { name: 'name', type: 'VARCHAR', encode: (r) => lit.str(r.name as string) },
          { name: 'definition', type: 'VARCHAR', encode: (r) => lit.str(r.definition as string) },
          { name: 'canonical_unit', type: 'VARCHAR', encode: (r) => lit.str(r.canonical_unit as string) },
          { name: 'uncertainty_semantics', type: 'VARCHAR', encode: (r) => lit.str(r.uncertainty_semantics as string) },
          { name: 'version', type: 'VARCHAR', encode: (r) => lit.str(r.version as string) },
        ],
        rows: [{ ...RAINFALL_INDICATOR }],
      },
      {
        table: 'dim_variable',
        file: 'dim_variable.parquet',
        columns: [
          { name: 'variable_name', type: 'VARCHAR', encode: (r) => lit.str(r.variable_name as string) },
          { name: 'dataset', type: 'VARCHAR', encode: (r) => lit.str(r.dataset as string) },
          { name: 'realizes_indicator_id', type: 'VARCHAR', encode: (r) => lit.str(r.realizes_indicator_id as string) },
          { name: 'unit', type: 'VARCHAR', encode: (r) => lit.str(r.unit as string) },
          { name: 'description', type: 'VARCHAR', encode: (r) => lit.str(r.description as string) },
        ],
        rows: [
          { variable_name: VARIABLE_DAILY, dataset: DATASET_NAME, realizes_indicator_id: RAINFALL_INDICATOR.indicator_id, unit: 'mm', description: 'Daily district rainfall depth (areal average, estimated).' },
          { variable_name: VARIABLE_MONTHLY, dataset: DATASET_NAME, realizes_indicator_id: RAINFALL_INDICATOR.indicator_id, unit: 'mm', description: 'Monthly rainfall accumulation over observed days (coverage-flagged, estimated).' },
        ],
      },
      {
        table: 'dim_place',
        file: 'dim_place.parquet',
        columns: [
          { name: 'place_id', type: 'VARCHAR', encode: (r) => lit.str(r.place_id as string) },
          { name: 'level', type: 'VARCHAR', encode: (r) => lit.str(r.level as string) },
          { name: 'name', type: 'VARCHAR', encode: (r) => lit.str(r.name as string) },
          { name: 'state', type: 'VARCHAR', encode: (r) => lit.str(r.state as string) },
          { name: 'source_name', type: 'VARCHAR', encode: (r) => lit.str(r.source_name as string) },
          { name: 'admin_system', type: 'VARCHAR', encode: (r) => lit.str(r.admin_system as string) },
          { name: 'boundary_vintage', type: 'VARCHAR', encode: (r) => lit.str(r.boundary_vintage as string) },
          { name: 'has_geometry', type: 'BOOLEAN', encode: () => lit.bool(false) },
          { name: 'geometry_status', type: 'VARCHAR', encode: () => lit.str('DEFERRED — spine undeclared; Survey of India (WSA-S-03) is the candidate') },
        ],
        rows: PLACES as unknown as Record<string, unknown>[],
      },
    ];
  },

  datasetVersionMeta: {
    is_publishable: false,
    publication_block_reason: SLICE_GAPS.publicationBlocked,
    known_gaps: SLICE_GAPS,
  },

  writeDataDictionary(dir: string, versionId: string, observations: Observation[]): void {
    const daily = observations.filter((o) => o.reference_period_type === 'day').length;
    const monthly = observations.filter((o) => o.reference_period_type === 'month').length;
    const md = `# Data dictionary — ${DATASET_NAME} / ${versionId}

**Immutable Dataset Version.** ${observations.length} Observations (${daily} daily + ${monthly} monthly),
all uncertainty class **estimated** (data-model.md M7: a gridded measurement areally averaged to a district).
**PROVISIONAL — not for publication** (${SLICE_GAPS.publicationBlocked})

## Files
| File | Canonical entity | Grain |
|---|---|---|
| \`observation.parquet\` | Observation | one row per (variable × place × period) |
| \`provenance.parquet\` | Provenance | one row per Observation (1:1) |
| \`crosswalk.parquet\` | Crosswalk | the grid→district reallocation (M7) |
| \`dim_indicator.parquet\` | Indicator (Reference plane) | \`rainfall-depth\` |
| \`dim_variable.parquet\` | Variable | daily / monthly, realizing the Indicator |
| \`dim_place.parquet\` | Place | district identity (geometry deferred) |
| \`dataset-version-manifest.json\` | Dataset Version | vintage, versions, gaps |

## observation.parquet columns
- \`observation_id\` — deterministic hash of (variable, place, boundary vintage, period, methodology version).
- \`value\` / \`unit\` — the number and its unit (mm). A number without a unit is not a fact.
- \`uncertainty_class\` — frozen taxonomy; here always **estimated** (M7).
- \`reference_period_start/end\` + \`calendar\` — clock 1: what the value is *about* (M5).
- \`coverage_days\` / \`coverage_days_possible\` / \`coverage_fraction\` / \`is_complete\` — honest completeness.
- \`provenance_id\` — resolves 1:1 to \`provenance.parquet\` → Source (IMD) → raw snapshot → Citation.
- Vintage (clock 2 — when we knew it) is on the Dataset Version manifest, not the row.

Every figure traces to its Source in one join: \`observation → provenance.citation_text / source_register_ids\`.
`;
    writeFileSync(join(dir, 'data-dictionary.md'), md);
  },
};

/**
 * datasets/reservoir/spec.ts — CWC weekly reservoir storage (B02), as a DatasetSpec.
 *
 * The second, deliberately DIFFERENT government dataset, chosen to validate the B01 architecture
 * rather than merely add data. Where rainfall is a FLOW areally averaged onto an administrative
 * DISTRICT (→ estimated via an upstream crosswalk, M7), reservoir live storage is a STOCK gauged
 * at a POINT (→ measured, no crosswalk, M7 dormant). It stresses exactly the seams B01 baked in:
 *
 *   - Place is a POINT (a monitored reservoir), not an admin-2 district (data-model.md, Place kinds).
 *   - uncertainty class is MEASURED, and NO value-reallocating crosswalk applies (the exact
 *     inverse of rainfall) — B01's "nothing may remain measured" gate was rainfall-specific.
 *   - the reference period is an INSTANT (a stock read on a day), not a day/month interval.
 *   - a stock is NOT accumulated: there is no monthly SUM (rainfall's second grain is meaningless
 *     here) — B01's daily+monthly derivation was flow-specific.
 *   - acquisition spans MANY resources (one data.gov.in resource per month), not one paginated
 *     resource filtered by year.
 *
 * Sources & scope trace to DR-0003 #2 (reservoir storage → CWC) and the Source Register (WSA-S-10/22).
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { UncertaintyClass } from '../../lib/canon.ts';
import { numOrNull } from '../../lib/datagovin.ts';
import { lit, type ColumnDef, type Duck } from '../../lib/duck.ts';
import type { AcquireTask, AcquisitionPlan, DatasetSpec, DeriveContext, DeriveResult, DimTable } from '../../lib/spec.ts';
import type { Observation, ObservationCore } from '../../lib/types.ts';

// ── Declared source of truth for reservoir storage (DR-0003 #2; Source Register WSA-S-10/22) ──
const SOURCE = {
  sourceRegisterId: 'WSA-S-10',
  accessRouteRegisterId: 'WSA-S-22',
  origin:
    'Central Water Commission (CWC) — Reservoir Level & Storage Bulletin / Reservoir Storage ' +
    'Monitoring System (RSMS). Live storage is gauged at each monitored reservoir and reported by ' +
    'the project authority to CWC.',
  agencyLabelInData: 'CWC',
  storageClass: 'measured' as UncertaintyClass, // gauge reading at a point; no reallocation → M7 dormant
} as const;

const METHODOLOGY_VERSION = 'wsa-methodology-v0.1.0-slice2';
const DATASET_NAME = 'reservoir-storage';
const PAGE_LIMIT = 100; // one reservoir × one month ≈ 30 daily rows → a single page

const INDICATOR = {
  indicator_id: 'reservoir-live-storage',
  name: 'Reservoir live storage',
  definition:
    'Live water storage held in a reservoir as of an instant, gauged at the dam — the stock of ' +
    'usable surface water behind the structure.',
  canonical_unit: 'BCM', // billion cubic metres (as published by CWC)
  uncertainty_semantics:
    'measured: a gauge reading at the reservoir (a point), reported by the project authority. ' +
    'It is NOT spatially reallocated, so no value-reallocating crosswalk applies and M7 does not fire.',
  version: 'v1',
} as const;
const VARIABLE_DAILY = 'reservoir_live_storage_daily';

// ── This slice's scope: 3 major Maharashtra reservoirs, water year 2010 (parallels the rainfall slice) ──
const SLICE = {
  waterYear: 2010,
  windowStart: '2010-06-01',
  windowEnd: '2011-05-31',
} as const;

/** Point Places (data-model.md, Place kind = point). `source_name` is the EXACT CWC string. */
type RPlace = {
  place_id: string; name: string; state: string; source_name: string; basin: string;
};
const PLACES: RPlace[] = [
  { place_id: 'in-cwc-jayakwadi-nath-sagar', name: 'Jayakwadi (Nath Sagar)', state: 'Maharashtra', source_name: 'Jayakwadi\\Nath Sagar', basin: 'Godavari Basin' },
  { place_id: 'in-cwc-ujjani-bhima', name: 'Ujjani (Bhima)', state: 'Maharashtra', source_name: 'Bhima\\Ujjani Reservoir', basin: 'Krishna Basin' },
  { place_id: 'in-cwc-isapur', name: 'Isapur', state: 'Maharashtra', source_name: 'Isapur Reservoir', basin: 'Godavari Basin' },
];
const BY_SOURCE_NAME = new Map(PLACES.map((p) => [p.source_name, p]));
const PLACE_LEVEL = 'point'; // Geography ranks: … → locality → point
const BOUNDARY_VINTAGE = 'n/a-point-place'; // a point has no administrative boundary
const ADMIN_SYSTEM = 'cwc-reservoir-names';

/** The 12 data.gov.in monthly resources covering water year 2010 (Jun 2010 – May 2011). */
const MONTH_RESOURCES: { label: string; resourceId: string }[] = [
  { label: 'June 2010', resourceId: 'd0de3f8f-0c94-4132-bb79-ab442e174479' },
  { label: 'July 2010', resourceId: '9d175e17-a46b-478b-b3a5-d5784cc76415' },
  { label: 'August 2010', resourceId: '57165ca6-e1ed-4a67-bd53-2d922b63f109' },
  { label: 'September 2010', resourceId: 'e8f2054a-b1e9-4003-a6f8-f41f88c07a47' },
  { label: 'October 2010', resourceId: '3457df5c-d4a6-438d-9f1e-fe7665756c47' },
  { label: 'November 2010', resourceId: 'db29451c-d7a2-4305-ae26-17e512bb701e' },
  { label: 'December 2010', resourceId: '2c78dfb0-018a-4bbe-9731-ab050762ffff' },
  { label: 'January 2011', resourceId: '8bbcb153-54ec-40dc-91dc-c6c487d0c346' },
  { label: 'February 2011', resourceId: '95d20808-1c68-4ecf-bac6-51f7a750371a' },
  { label: 'March 2011', resourceId: 'e878dfff-8978-4771-862d-7f6f5eeedcf8' },
  { label: 'April 2011', resourceId: '4f7e64a9-10c7-4409-92cc-292664413d22' },
  { label: 'May 2011', resourceId: '12f7e3da-211a-4d89-bcd9-67cec664d7a1' },
];

const KNOWN_GAPS = {
  reservoirPointGeometryDeferred:
    'The CWC datastore resource carries NO reservoir coordinate. The Place holds identity (name + ' +
    'basin) but no geometry — a point without a location. Point geometry is deferred (GIS).',
  reservoirToDistrictDeferred:
    'The CWC resource carries no state/district. Reservoir→district assignment is a spatial-join trap ' +
    'deferred to GIS/Reconcile (DR-0003). `state = Maharashtra` here is asserted from domain knowledge, ' +
    'not sourced; any reservoir-to-district reallocation would itself fire M7 (measured → estimated).',
  monitoredSetDiscontinuity:
    'The CWC monitored-reservoir SET grows across editions (reported counts 150→155→161→166), so national ' +
    'aggregates are not strictly comparable across long spans (DR-0003; WSA-S-10). This slice fixes a ' +
    '3-reservoir set for one water year — recorded, never smoothed (Principle 8).',
  percentAndAggregateDeferred:
    'Only the MEASURED daily live-storage atom (BCM) is emitted. "% of live capacity" — the most-read ' +
    'CWC figure — and any basin/national aggregate are deferred derived views (parallels rainfall ' +
    'deferring its annual total): honest atoms first.',
  publicationBlocked:
    'DR-0003 is Proposed, not signed; the per-resource GODL license label is unconfirmed (portal 403). ' +
    'Publication of any derived figure is BLOCKED (INV-8). This pipeline builds & reconciles only.',
  coverageSparse:
    'Storage reads "NA" on many reservoir-days (especially pre-monsoon). A missing reading is a GAP, ' +
    'never a zero (an unreported reservoir is not an empty one; N4).',
} as const;

function citation(sha: string): string {
  return (
    `Central Water Commission (CWC) — reservoir live storage from the CWC Reservoir Storage ` +
    `Bulletin / RSMS. Accessed via data.gov.in (GODL-India), resource ${SOURCE.sourceRegisterId}; ` +
    `raw snapshot ${sha.slice(0, 12)} (vintage recorded on the Dataset Version manifest). ` +
    `Uncertainty: MEASURED (gauged live storage at the reservoir; no reallocation). ` +
    `PROVISIONAL — NOT FOR PUBLICATION (DR-0003 unsigned; GODL label unconfirmed).`
  );
}

export const reservoirSpec: DatasetSpec = {
  datasetName: DATASET_NAME,
  sourceSlug: 'cwc-reservoir-godl',
  methodologyVersion: METHODOLOGY_VERSION,

  // ── Stage 0 — acquire (reservoir × month-resource; NOT one paginated resource) ──
  acquisitionPlan(): AcquisitionPlan {
    const tasks: AcquireTask[] = [];
    for (const m of MONTH_RESOURCES) {
      for (const p of PLACES) {
        tasks.push({
          resourceId: m.resourceId,
          filters: { 'filters[_reservoir_name_]': p.source_name },
          label: `${p.name} · ${m.label}`,
        });
      }
    }
    return {
      tasks,
      pageLimit: PAGE_LIMIT,
      scope: {
        state: 'Maharashtra',
        reservoirs: PLACES.map((p) => p.name),
        waterYear: SLICE.waterYear,
        window: [SLICE.windowStart, SLICE.windowEnd],
        month_resources: MONTH_RESOURCES.length,
      },
      manifest: {
        source_register_id: SOURCE.sourceRegisterId,
        access_route_register_id: SOURCE.accessRouteRegisterId,
        origin: SOURCE.origin,
        agency_label_in_data: SOURCE.agencyLabelInData,
        resource_ids: MONTH_RESOURCES.map((m) => m.resourceId),
        license_as_observed:
          'GODL-India (access route data.gov.in). Per-resource GODL label UNCONFIRMED (portal 403). ' +
          'INV-8: blocks PUBLICATION, not build.',
        format: 'application/json (data.gov.in datastore) → captured as NDJSON, field values unaltered',
        notes: [
          'Provenance terminates at CWC (WSA-S-10); data.gov.in (WSA-S-22) is the access route, not the terminus.',
          'Acquired as one resource PER MONTH (12), filtered by reservoir name — a different acquisition topology from IMD.',
          'Duplicates preserved here (source truth); deduped in Stage 2 with stated reasoning.',
          'The API key is redacted from all recorded URLs and is never stored in any artifact.',
        ],
      },
    };
  },

  // ── Stage 1 — parse & stage ────────────────────────────────────────────────────
  stagingTable: 'staging_reservoir',
  stagingFilePrefix: 'reservoir',
  stagingColumns: [
    { name: 'reservoir_source_name', type: 'VARCHAR', encode: (r) => lit.str(r.reservoir_source_name as string) },
    { name: 'basin', type: 'VARCHAR', encode: (r) => lit.str(r.basin as string) },
    { name: 'subbasin', type: 'VARCHAR', encode: (r) => lit.str(r.subbasin as string) },
    { name: 'agency_name', type: 'VARCHAR', encode: (r) => lit.str(r.agency_name as string) },
    { name: 'obs_date', type: 'DATE', encode: (r) => lit.date(r.obs_date as string) },
    { name: 'year', type: 'INTEGER', encode: (r) => lit.int(r.year as number) },
    { name: 'full_reservoir_level_m', type: 'DOUBLE', encode: (r) => lit.dbl(r.full_reservoir_level_m as number | null) },
    { name: 'live_capacity_bcm', type: 'DOUBLE', encode: (r) => lit.dbl(r.live_capacity_bcm as number | null) },
    { name: 'storage_bcm', type: 'DOUBLE', encode: (r) => lit.dbl(r.storage_bcm as number | null) },
    { name: 'level_m', type: 'DOUBLE', encode: (r) => lit.dbl(r.level_m as number | null) },
    { name: 'raw_snapshot_sha256', type: 'VARCHAR', encode: (r) => lit.str(r.raw_snapshot_sha256 as string) },
    { name: 'source_register_id', type: 'VARCHAR', encode: (r) => lit.str(r.source_register_id as string) },
  ] as ColumnDef[],

  mapRow(rec, snapshotSha) {
    return {
      reservoir_source_name: String(rec['_reservoir_name_'] ?? ''),
      basin: String(rec['basin'] ?? ''),
      subbasin: String(rec['subbasin'] ?? ''),
      agency_name: String(rec['_agency_name'] ?? ''),
      obs_date: String(rec['_date'] ?? '').slice(0, 10), // strip time (M5: keep the day)
      year: Number(rec['year']),
      full_reservoir_level_m: numOrNull(rec['full_reservoir_level']),
      live_capacity_bcm: numOrNull(rec['live_capacity_frl']),
      storage_bcm: numOrNull(rec['storage']), // "NA" → null (a GAP, not a zero — N4)
      level_m: numOrNull(rec['_level']),
      raw_snapshot_sha256: snapshotSha,
      source_register_id: SOURCE.sourceRegisterId,
    };
  },

  vp1(row, i) {
    const problems: string[] = [];
    const name = row.reservoir_source_name as string;
    const obs_date = row.obs_date as string;
    const year = row.year as number;
    const storage = row.storage_bcm as number | null;
    if (!name) problems.push(`row ${i}: missing reservoir name`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(obs_date)) problems.push(`row ${i}: bad date "${obs_date}"`);
    if (!Number.isInteger(year)) problems.push(`row ${i}: bad year "${year}"`);
    if (storage !== null && storage < 0) problems.push(`row ${i}: negative storage ${storage}`);
    if (!BY_SOURCE_NAME.has(name)) problems.push(`row ${i}: reservoir "${name}" outside slice`);
    return problems;
  },

  // ── Stage 2 — derive: daily instant live storage (a STOCK; no accumulation) ────
  async derive({ duck, stagingPath, snapshotSha }: DeriveContext): Promise<DeriveResult> {
    const staged = stagingPath.replace(/'/g, "''");
    const win = `SELECT * FROM read_parquet('${staged}') WHERE obs_date BETWEEN DATE '${SLICE.windowStart}' AND DATE '${SLICE.windowEnd}'`;

    // VP2 pre-check: no duplicate (reservoir,date) carries CONFLICTING storage (never averaged).
    const conflicts = await duck.all(`
      WITH win AS (${win})
      SELECT reservoir_source_name, strftime(obs_date,'%Y-%m-%d') AS d, COUNT(DISTINCT storage_bcm) AS ndv
      FROM win WHERE storage_bcm IS NOT NULL
      GROUP BY 1,2 HAVING COUNT(DISTINCT storage_bcm) > 1
      ORDER BY 1,2`);
    if (conflicts.length > 0)
      throw new Error(
        `VP2 FAILED: ${conflicts.length} (reservoir,date) groups have CONFLICTING duplicate storage. ` +
          `Reconciliation requires stated reasoning — never a silent average (roles.md). First: ${JSON.stringify(conflicts[0])}`
      );

    const naRes = await duck.all(`WITH win AS (${win}) SELECT COUNT(*) AS na FROM win WHERE storage_bcm IS NULL`);
    const na_rows = Number((naRes[0]?.na as number | undefined) ?? 0);
    const valRes = await duck.all(`WITH win AS (${win}) SELECT COUNT(*) AS v FROM win WHERE storage_bcm IS NOT NULL`);
    const value_rows = Number((valRes[0]?.v as number | undefined) ?? 0);

    // Daily deduped storage (the honest atom). Also carry capacity to flag above-FRL readings.
    const daily = (await duck.all(`
      WITH win AS (${win})
      SELECT reservoir_source_name AS name, strftime(obs_date,'%Y-%m-%d') AS d,
             any_value(storage_bcm) AS storage, any_value(live_capacity_bcm) AS cap, COUNT(*) AS nrows
      FROM win WHERE storage_bcm IS NOT NULL
      GROUP BY 1,2 ORDER BY 1,2`)) as { name: string; d: string; storage: number; cap: number | null; nrows: number }[];
    const distinctDailyReadings = daily.length;
    const duplicateRowsCollapsed = value_rows - distinctDailyReadings;

    const MEASURED = SOURCE.storageClass;
    const basis =
      'live storage gauged at the reservoir and reported by the project authority to CWC — a direct ' +
      'measurement at a point Place; no spatial reallocation, so measured (data-model.md M7 does not fire).';
    const sot = `${SOURCE.sourceRegisterId} (CWC Reservoir Storage Bulletin, via data.gov.in GODL) [PROVISIONAL — publication blocked]`;
    const emissions: { core: ObservationCore; method: string }[] = [];
    let aboveFrl = 0;

    for (const r of daily) {
      const place = BY_SOURCE_NAME.get(r.name);
      if (!place) continue;
      if (r.cap != null && r.storage > r.cap) aboveFrl++;
      emissions.push({
        core: {
          dataset: DATASET_NAME, variable_name: VARIABLE_DAILY, indicator_id: INDICATOR.indicator_id,
          place_id: place.place_id, place_level: PLACE_LEVEL, boundary_vintage: BOUNDARY_VINTAGE,
          reference_period_type: 'instant', reference_period_start: r.d, reference_period_end: r.d,
          calendar: 'gregorian-day', value: Math.round(r.storage * 1e6) / 1e6, unit: INDICATOR.canonical_unit,
          uncertainty_class: MEASURED, uncertainty_basis: basis,
          coverage_days: 1, coverage_days_possible: 1, coverage_fraction: 1, is_complete: true,
          source_of_truth: sot, water_year: SLICE.waterYear,
        },
        method:
          r.nrows > 1
            ? `ingest CWC gauged live storage; collapsed ${r.nrows} identical duplicate rows`
            : 'ingest CWC gauged live storage',
      });
    }

    const reconciliationNotes = [
      `Windowed to water year ${SLICE.waterYear} [${SLICE.windowStart}..${SLICE.windowEnd}] across 12 monthly CWC resources.`,
      `Dropped ${na_rows} NA rows as GAPS (storage="NA"; not zeros — an unreported reservoir is not an empty one; N4).`,
      `Collapsed ${duplicateRowsCollapsed} duplicate rows across ${distinctDailyReadings} distinct (reservoir,day) readings; ` +
        `0 value conflicts observed — any conflict would halt the build (VP2), never a silent average.`,
      `All ${emissions.length} observations classed MEASURED: a live-storage gauge reading at a POINT reservoir. ` +
        `NO value-reallocating crosswalk applies, so M7 is dormant — the exact counterpoint to rainfall's estimated district areal average.`,
      `Storage is a STOCK: no monthly/annual accumulation is emitted (summing daily storages is meaningless). ` +
        `A month-end snapshot or monthly-mean grain, and "% of live capacity", are deferred derived views.`,
      `${aboveFrl} reservoir-days reported storage above live capacity at FRL (above-FRL / flood cushion) — flagged, not clamped.`,
      `The CWC monitored-reservoir set grows across editions (150→155→161→166); this slice fixes a 3-reservoir set — the discontinuity is recorded, not smoothed (DR-0003).`,
    ];

    return {
      emissions,
      provenanceTemplate: {
        methodology_version: METHODOLOGY_VERSION,
        crosswalk_id: null, // NO value-reallocating crosswalk — a measured point reading (M7 dormant)
        raw_snapshot_hashes: [snapshotSha],
        source_register_ids: [SOURCE.sourceRegisterId],
        access_route_register_id: SOURCE.accessRouteRegisterId,
        source_origin: SOURCE.origin,
        citation_text: citation(snapshotSha),
      },
      // crosswalk intentionally omitted — none applies.
      reconciliationNotes,
    };
  },

  // ── Stage 2 extra — dataset-specific semantic gate (measured is the honest expectation) ──
  vp2Extra(observations: Observation[]) {
    const notMeasured = observations.filter((o) => o.uncertainty_class !== 'measured');
    if (notMeasured.length > 0)
      throw new Error(
        `VP2 FAILED: ${notMeasured.length} reservoir observations are not 'measured'. CWC live-storage ` +
          `gauge readings at a point are measured by construction (no reallocation).`
      );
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
        rows: [{ ...INDICATOR }],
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
          { variable_name: VARIABLE_DAILY, dataset: DATASET_NAME, realizes_indicator_id: INDICATOR.indicator_id, unit: 'BCM', description: 'Daily gauged live storage at a monitored reservoir (a stock, measured).' },
        ],
      },
      {
        table: 'dim_place',
        file: 'dim_place.parquet',
        columns: [
          { name: 'place_id', type: 'VARCHAR', encode: (r) => lit.str(r.place_id as string) },
          { name: 'level', type: 'VARCHAR', encode: () => lit.str(PLACE_LEVEL) },
          { name: 'name', type: 'VARCHAR', encode: (r) => lit.str(r.name as string) },
          { name: 'state', type: 'VARCHAR', encode: (r) => lit.str(r.state as string) },
          { name: 'source_name', type: 'VARCHAR', encode: (r) => lit.str(r.source_name as string) },
          { name: 'basin', type: 'VARCHAR', encode: (r) => lit.str(r.basin as string) },
          { name: 'admin_system', type: 'VARCHAR', encode: () => lit.str(ADMIN_SYSTEM) },
          { name: 'boundary_vintage', type: 'VARCHAR', encode: () => lit.str(BOUNDARY_VINTAGE) },
          { name: 'has_geometry', type: 'BOOLEAN', encode: () => lit.bool(false) },
          { name: 'geometry_status', type: 'VARCHAR', encode: () => lit.str('DEFERRED — point coordinate not in the CWC resource; reservoir→district linkage deferred to GIS') },
        ],
        rows: PLACES as unknown as Record<string, unknown>[],
      },
    ];
  },

  datasetVersionMeta: {
    is_publishable: false,
    publication_block_reason: KNOWN_GAPS.publicationBlocked,
    known_gaps: KNOWN_GAPS,
  },

  writeDataDictionary(dir: string, versionId: string, observations: Observation[]): void {
    const md = `# Data dictionary — ${DATASET_NAME} / ${versionId}

**Immutable Dataset Version.** ${observations.length} Observations (daily instant live-storage readings),
all uncertainty class **measured** (data-model.md: a gauge reading at a POINT reservoir; no reallocation, so M7 does not fire).
**PROVISIONAL — not for publication** (${KNOWN_GAPS.publicationBlocked})

This is the B02 dataset: the SAME engine and canonical model as the IMD rainfall slice, on a structurally
different source. Contrast with \`district-rainfall\`: that is a FLOW area-averaged onto a district (→ estimated,
via a crosswalk); this is a STOCK gauged at a point (→ measured, no crosswalk).

## Files
| File | Canonical entity | Grain |
|---|---|---|
| \`observation.parquet\` | Observation | one row per (reservoir × day) live-storage reading |
| \`provenance.parquet\` | Provenance | one row per Observation (1:1); \`crosswalk_id\` is NULL (M7 dormant) |
| \`dim_indicator.parquet\` | Indicator (Reference plane) | \`reservoir-live-storage\` (BCM) |
| \`dim_variable.parquet\` | Variable | daily live storage, realizing the Indicator |
| \`dim_place.parquet\` | Place | reservoir POINT identity (geometry deferred) |
| \`dataset-version-manifest.json\` | Dataset Version | vintage, versions, gaps |

*(No \`crosswalk.parquet\`: no value-reallocating crosswalk applies. Its absence is itself the finding.)*

## observation.parquet columns
- \`observation_id\` — deterministic hash of (variable, place, boundary vintage, period, methodology version).
- \`value\` / \`unit\` — live storage and its unit (BCM). A number without a unit is not a fact.
- \`uncertainty_class\` — frozen taxonomy; here always **measured** (gauge reading; no reallocation).
- \`reference_period_type\` — **instant** (a stock read on a day), not a day/month interval.
- \`reference_period_start/end\` + \`calendar\` — clock 1: what the value is *about* (M5).
- \`provenance_id\` — resolves 1:1 to \`provenance.parquet\` → Source (CWC) → raw snapshot → Citation.
- Vintage (clock 2 — when we knew it) is on the Dataset Version manifest, not the row.

Every figure traces to its Source in one join: \`observation → provenance.citation_text / source_register_ids\` (→ CWC).
`;
    writeFileSync(join(dir, 'data-dictionary.md'), md);
  },
};

/**
 * snapshot/build.ts — the District Snapshot Builder, executed (the reader-artifact projection).
 *
 * This is the Stage-4 projection of `docs/build-pipeline.md` (A8, "per-district JSON"): it reads the
 * immutable Dataset Versions the Data Engineer minted (Stages 0–3) and the immutable integration, and
 * projects them — per Place — into a single legible, self-describing payload that every downstream
 * consumer (frontend, API, search, map, export) can read WITHOUT touching raw data or DuckDB.
 *
 * It sits ON TOP of the ingestion + integration layers and reuses their primitives (Duck, hash, canon)
 * unchanged. It touches neither dataset spec, nor Stages 0–3, nor the integration build. It is a pure,
 * deterministic function of the pinned input versions — so a re-run yields byte-identical snapshots and
 * the same content-addressed id (INV-7). No wall-clock enters a snapshot's content; the build vintage
 * (M5 clock-2) is stamped by mint(), not here.
 *
 * The ONE rule that governs every choice (the same rule the integration obeyed): project ONLY what the
 * observatory genuinely knows about THIS district, and refuse every attribution it cannot honestly make.
 * Rainfall is district-resolved (estimated). Reservoir storage is a point-Place measurement whose
 * reservoir→district crosswalk is DEFERRED (DR-0003) — so it is carried as clearly-flagged REGIONAL
 * context, never as a district indicator (INV-6: no silent spatial lie).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  CANON_VERSION,
  DATA_MODEL_VERSION,
  PATHS,
  STACK_VERSION,
  UNCERTAINTY_CLASSES,
  type UncertaintyClass,
} from '../lib/canon.ts';
import { Duck } from '../lib/duck.ts';
import type {
  CrosswalkNote,
  DimensionStatus,
  DistrictSnapshotDraft,
  IndicatorSeries,
  MethodologyRef,
  PinnedInput,
  ProvenanceBlock,
  RegionalContext,
  SnapshotIndicator,
  SnapshotObservation,
  SourceRef,
} from './types.ts';

export const SNAPSHOT_SCHEMA = 'wsa-district-snapshot/v1 (PROVISIONAL — pre Design Brief)';
export const SNAPSHOT_SET_NAME = 'district-availability';
export const BUILDER_METHODOLOGY_VERSION = 'wsa-snapshot-v0.1.0-availability-wy2010';

const SEP = ''; // unit separator — split list columns read as delimited strings
const q = (dir: string, f: string) => join(dir, f).replace(/'/g, "''");

// ── The five Charter §9 water-security dimensions, in the Charter's order ─────────────
const DIMENSIONS = ['availability', 'access', 'quality', 'reliability', 'resilience-governance'] as const;

type VersionRef = { dir: string; manifest: Record<string, unknown> };

/** Resolve the latest immutable version dir of a dataset (or integration) and read its manifest to pin it. */
function latest(baseDir: string, manifestFile: string): VersionRef {
  const dirs = readdirSync(baseDir)
    .map((d) => join(baseDir, d))
    .filter((d) => statSync(d).isDirectory())
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (dirs.length === 0) throw new Error(`no version under ${baseDir} — run its pipeline first.`);
  const dir = dirs[0]!;
  return { dir, manifest: JSON.parse(readFileSync(join(dir, manifestFile), 'utf8')) };
}

/** The raw shape of one observation row joined to its provenance, as read from Parquet. */
type ObsRow = {
  observation_id: string;
  variable_name: string;
  indicator_id: string;
  reference_period_type: string;
  rp_start: string;
  rp_end: string;
  calendar: string;
  value: number;
  unit: string;
  uncertainty_class: UncertaintyClass;
  uncertainty_basis: string;
  coverage_days: number;
  coverage_days_possible: number;
  coverage_fraction: number;
  is_complete: boolean;
  water_year: number;
  provenance_id: string;
  method: string;
  methodology_version: string;
  crosswalk_id: string | null;
  src_ids: string;
  access_route_register_id: string;
  source_origin: string;
  citation_text: string;
  raw_hashes: string;
};

export type SnapshotBuildResult = {
  drafts: DistrictSnapshotDraft[];
  inputs: PinnedInput[];
};

export async function buildSnapshots(): Promise<SnapshotBuildResult> {
  const rain = latest(join(PATHS.datasets, 'district-rainfall'), 'dataset-version-manifest.json');
  const res = latest(join(PATHS.datasets, 'reservoir-storage'), 'dataset-version-manifest.json');
  const integ = latest(join(PATHS.repoRoot, 'data/integrations/rainfall-x-reservoir-availability'), 'integration-manifest.json');

  const inputs: PinnedInput[] = [
    pinDatasetVersion('rainfall', 'district-rainfall', rain.manifest, true),
    pinDatasetVersion('reservoir', 'reservoir-storage', res.manifest, false),
    {
      role: 'integration',
      kind: 'integration-version',
      name: String(integ.manifest.integration_name),
      version_id: String(integ.manifest.integration_version_id),
      content_fingerprint: String(integ.manifest.content_fingerprint),
      vintage_retrieved_at: null, // a derived integration has no raw-capture clock; its vintage is build-time
      source_register_ids: sourcesFromIntegration(integ.manifest),
      is_publishable: Boolean(integ.manifest.is_publishable),
      district_resolved: false,
    },
  ];
  // Publication floor (INV-8): the snapshot is publishable only if EVERY input is.
  const anyBlocked = inputs.some((i) => !i.is_publishable);

  const duck = await Duck.open();
  await duck.run(`CREATE VIEW rain_obs  AS SELECT * FROM read_parquet('${q(rain.dir, 'observation.parquet')}')`);
  await duck.run(`CREATE VIEW rain_prov AS SELECT * FROM read_parquet('${q(rain.dir, 'provenance.parquet')}')`);
  await duck.run(`CREATE VIEW rain_place AS SELECT * FROM read_parquet('${q(rain.dir, 'dim_place.parquet')}')`);
  await duck.run(`CREATE VIEW rain_ind   AS SELECT * FROM read_parquet('${q(rain.dir, 'dim_indicator.parquet')}')`);
  await duck.run(`CREATE VIEW rain_xwalk AS SELECT * FROM read_parquet('${q(rain.dir, 'crosswalk.parquet')}')`);
  await duck.run(`CREATE VIEW res_place  AS SELECT * FROM read_parquet('${q(res.dir, 'dim_place.parquet')}')`);
  await duck.run(`CREATE VIEW res_ind    AS SELECT * FROM read_parquet('${q(res.dir, 'dim_indicator.parquet')}')`);

  // Reference-plane definition (global) + the declared M7 crosswalk — shared across all districts.
  const indicatorDef = (await duck.all(`SELECT * FROM rain_ind LIMIT 1`))[0] as Record<string, unknown>;
  const xwalkRow = (await duck.all(`SELECT * FROM rain_xwalk LIMIT 1`))[0] as Record<string, unknown> | undefined;
  const crosswalk = xwalkRow ? crosswalkNote(xwalkRow) : null;

  // The shared regional context (state scale) — computed once from the pinned integration + reservoir dims.
  const regional = await buildRegionalContext(duck, integ);

  const districts = (await duck.all(`SELECT * FROM rain_place ORDER BY place_id`)) as Record<string, unknown>[];
  if (districts.length === 0) throw new Error('no districts in the rainfall Dataset Version — nothing to snapshot.');

  const drafts: DistrictSnapshotDraft[] = [];
  for (const d of districts) {
    const placeId = String(d.place_id);
    const rows = (await duck.all(`
      SELECT o.observation_id, o.variable_name, o.indicator_id, o.reference_period_type,
             strftime(o.reference_period_start,'%Y-%m-%d') AS rp_start,
             strftime(o.reference_period_end,'%Y-%m-%d')   AS rp_end,
             o.calendar, o.value, o.unit, o.uncertainty_class, o.uncertainty_basis,
             o.coverage_days, o.coverage_days_possible, o.coverage_fraction, o.is_complete,
             o.water_year, o.provenance_id,
             p.method, p.methodology_version, p.crosswalk_id,
             array_to_string(p.source_register_ids, '${SEP}')  AS src_ids,
             p.access_route_register_id, p.source_origin, p.citation_text,
             array_to_string(p.raw_snapshot_hashes, '${SEP}')  AS raw_hashes
      FROM rain_obs o JOIN rain_prov p USING (observation_id)
      WHERE o.place_id = '${placeId.replace(/'/g, "''")}'
      ORDER BY o.variable_name, o.reference_period_start, o.observation_id`)) as unknown as ObsRow[];

    if (rows.length === 0) throw new Error(`district ${placeId} has no rainfall observations — refusing to emit an empty district fact.`);

    const indicators = buildIndicators(
      placeId,
      rows,
      indicatorDef,
      crosswalk,
      String(rain.manifest.dataset_version_id),
      String(rain.manifest.content_fingerprint)
    );
    drafts.push(assembleDraft(d, indicators, regional, inputs, rain, res, integ, anyBlocked));
  }

  await duck.close();
  // Stable order (determinism): snapshots ordered by place_id.
  drafts.sort((a, b) => a.district.place_id.localeCompare(b.district.place_id));
  return { drafts, inputs };
}

// ── Indicator + series construction (with the provenance-homogeneity gate) ────────────

function buildIndicators(
  placeId: string,
  rows: ObsRow[],
  indicatorDef: Record<string, unknown>,
  crosswalk: CrosswalkNote | null,
  datasetVersionId: string,
  datasetFingerprint: string
): SnapshotIndicator[] {
  // Group rows by variable (each Variable grain is one Indicator Series).
  const byVariable = new Map<string, ObsRow[]>();
  for (const r of rows) {
    let arr = byVariable.get(r.variable_name);
    if (!arr) {
      arr = [];
      byVariable.set(r.variable_name, arr);
    }
    arr.push(r);
  }

  const series: IndicatorSeries[] = [];
  for (const [variable, vrows] of [...byVariable.entries()].sort((a, b) => grainRank(a[0]) - grainRank(b[0]))) {
    series.push(buildSeries(placeId, variable, vrows, datasetVersionId, datasetFingerprint));
  }

  return [
    {
      indicator_id: String(indicatorDef.indicator_id),
      name: String(indicatorDef.name),
      definition: String(indicatorDef.definition),
      canonical_unit: String(indicatorDef.canonical_unit),
      uncertainty_semantics: String(indicatorDef.uncertainty_semantics),
      definition_version: String(indicatorDef.version),
      dataset: 'district-rainfall',
      dataset_version_id: datasetVersionId,
      crosswalk,
      series,
    },
  ];
}

/** Monthly (the reader-relevant accumulation) before daily (the atom), so the payload reads headline-first. */
function grainRank(variable: string): number {
  return variable.includes('monthly') ? 0 : variable.includes('daily') ? 1 : 2;
}

function buildSeries(
  placeId: string,
  variable: string,
  vrows: ObsRow[],
  datasetVersionId: string,
  datasetFingerprint: string
): IndicatorSeries {
  // VP-S1 — SHARED-lineage homogeneity: every observation in a series must share ONE source/citation
  // lineage, or the citation cannot be factored and the build halts (no silent merge of distinct
  // sources). The per-fact `method` (which days were summed) legitimately varies and is carried
  // per-observation, so it is deliberately NOT part of this key.
  const key = (r: ObsRow) =>
    [r.methodology_version, r.crosswalk_id ?? '∅', r.src_ids, r.access_route_register_id, r.citation_text, r.raw_hashes].join('|');
  const first = vrows[0]!;
  for (const r of vrows) {
    if (key(r) !== key(first))
      throw new Error(`VP-S1 FAILED: series ${placeId}/${variable} has heterogeneous provenance — cannot factor one Citation; provenance must be carried per-observation instead.`);
  }
  // VP-S2 — frozen taxonomy membership + intra-series class homogeneity (a series is one class).
  for (const r of vrows) {
    if (!UNCERTAINTY_CLASSES.includes(r.uncertainty_class))
      throw new Error(`VP-S2 FAILED: observation ${r.observation_id} carries class '${r.uncertainty_class}' outside the frozen taxonomy (N1).`);
    if (r.uncertainty_class !== first.uncertainty_class)
      throw new Error(`VP-S2 FAILED: series ${placeId}/${variable} mixes uncertainty classes; a series is a single class.`);
  }
  // VP-S3 — data we cannot cite we do not use (D4/INV-2): a resolvable source + a citation, or halt.
  if (first.src_ids.length === 0 || first.citation_text.trim().length === 0)
    throw new Error(`VP-S3 FAILED: series ${placeId}/${variable} has no resolvable Source or Citation.`);

  const provenance: ProvenanceBlock = {
    methodology_version: first.methodology_version,
    crosswalk_id: first.crosswalk_id,
    source_register_ids: first.src_ids.split(SEP),
    access_route_register_id: first.access_route_register_id,
    source_origin: first.source_origin,
    raw_snapshot_hashes: first.raw_hashes.split(SEP),
    citation_text: first.citation_text,
    dataset_version_id: datasetVersionId,
    dataset_content_fingerprint: datasetFingerprint,
  };

  const isMonthly = variable.includes('monthly');
  const observations: SnapshotObservation[] = vrows.map((r) => ({
    observation_id: r.observation_id,
    reference_period: {
      type: r.reference_period_type,
      start: r.rp_start,
      end: r.rp_end,
      calendar: r.calendar,
      water_year: r.water_year,
    },
    value: round6(r.value),
    unit: r.unit,
    uncertainty_class: r.uncertainty_class,
    method: r.method, // the per-fact derivation note (varies per observation)
    // Coverage is meaningful for the monthly accumulation (observed vs. possible days); a single day is trivially complete.
    coverage: isMonthly
      ? {
          days: r.coverage_days,
          days_possible: r.coverage_days_possible,
          fraction: round6(r.coverage_fraction),
          is_complete: r.is_complete,
        }
      : null,
    provenance_id: r.provenance_id,
  }));

  const coverage_summary = isMonthly
    ? {
        observed_periods: vrows.length,
        complete_periods: vrows.filter((r) => r.is_complete).length,
        mean_coverage_fraction: round6(mean(vrows.map((r) => r.coverage_fraction))),
        period_span: { start: vrows[0]!.rp_start, end: vrows[vrows.length - 1]!.rp_end },
      }
    : {
        observed_periods: vrows.length,
        complete_periods: vrows.length,
        mean_coverage_fraction: null,
        period_span: { start: vrows[0]!.rp_start, end: vrows[vrows.length - 1]!.rp_end },
      };

  return {
    grain: isMonthly ? 'monthly' : 'daily',
    variable_name: variable,
    reference_period_type: first.reference_period_type,
    uncertainty_class: first.uncertainty_class,
    uncertainty_basis: first.uncertainty_basis,
    provenance,
    observation_count: observations.length,
    coverage_summary,
    observations,
  };
}

function crosswalkNote(x: Record<string, unknown>): CrosswalkNote {
  return {
    crosswalk_id: String(x.crosswalk_id),
    from_system: String(x.from_system),
    to_system: String(x.to_system),
    method: String(x.method),
    reallocates_values: Boolean(x.reallocates_values),
    class_effect: String(x.class_effect),
    performed_by: String(x.performed_by),
    boundary_vintage: String(x.boundary_vintage),
    error_note: String(x.error_note),
  };
}

// ── Regional context (state scale) — pinned reference to the integration, NOT a district fact ─────

async function buildRegionalContext(duck: Duck, integ: VersionRef): Promise<RegionalContext> {
  const reservoirs = (await duck.all(`SELECT * FROM res_place ORDER BY place_id`)) as Record<string, unknown>[];
  const resInd = (await duck.all(`SELECT * FROM res_ind LIMIT 1`))[0] as Record<string, unknown>;
  // The reservoir Indicator's uncertainty semantics lead with its class ("measured: …"). Parse + validate it.
  const resClassRaw = String(resInd.uncertainty_semantics).split(':')[0]?.trim() ?? '';
  const resClass: UncertaintyClass = UNCERTAINTY_CLASSES.includes(resClassRaw as UncertaintyClass)
    ? (resClassRaw as UncertaintyClass)
    : 'measured';

  // Compute the finding deterministically from the pinned integration bytes (a projection, not copied prose).
  const ixDir = integ.dir;
  await duck.run(`CREATE VIEW ix AS SELECT * FROM read_parquet('${q(ixDir, 'integrated_view.parquet')}')`);
  const fill = (await duck.all(`
    SELECT coalesce(sum(rainfall_mm_regional_mean),0) AS rain, coalesce(sum(storage_delta_bcm),0) AS dstore
    FROM ix WHERE reference_month BETWEEN '2010-06' AND '2010-12'`))[0] as { rain: number; dstore: number };
  const dry = (await duck.all(`
    SELECT coalesce(sum(rainfall_mm_regional_mean),0) AS rain, coalesce(sum(storage_delta_bcm),0) AS dstore
    FROM ix WHERE reference_month BETWEEN '2011-01' AND '2011-05'`))[0] as { rain: number; dstore: number };
  const peakStore = (await duck.all(`SELECT reference_month FROM ix WHERE storage_bcm_month_end_total IS NOT NULL ORDER BY storage_bcm_month_end_total DESC, reference_month LIMIT 1`))[0] as { reference_month: string };
  const peakRain = (await duck.all(`SELECT reference_month FROM ix WHERE rainfall_mm_regional_mean IS NOT NULL ORDER BY rainfall_mm_regional_mean DESC, reference_month LIMIT 1`))[0] as { reference_month: string };

  const ixId = String(integ.manifest.integration_version_id);
  const finding =
    `Across water year 2010 (monitored Maharashtra set): the monsoon window (Jun–Dec) delivered ~${fill.rain.toFixed(0)} mm ` +
    `of area-mean rain while monitored storage changed by ${signed(fill.dstore)} BCM; the dry window (Jan–May) added ` +
    `~${dry.rain.toFixed(0)} mm and storage changed by ${signed(dry.dstore)} BCM. Storage peaked in ${peakStore.reference_month}, ` +
    `rainfall in ${peakRain.reference_month} — a lag invisible in either dataset alone. Full derivation & provenance: integration ${ixId}.`;

  return {
    note: 'REGIONAL CONTEXT — NOT a fact about this district. Reservoir storage is measured at point reservoirs; the reservoir→district crosswalk is deferred (DR-0003), so the observatory cannot yet attribute this storage to any single district. The figures below describe Maharashtra’s monitored surface-water set at the STATE scale.',
    scope: 'state:Maharashtra',
    attributed_to_district: false,
    why_not_district_attributed:
      'The CWC resource carries no reservoir coordinate and no district; assigning a reservoir to a district would itself be a value-reallocating crosswalk (measured → estimated, M7) performed on undeclared geometry — a silent spatial lie (INV-6). It is refused until the reservoir→district crosswalk is sourced (GIS; DR-0003).',
    integration: {
      integration_version_id: ixId,
      content_fingerprint: String(integ.manifest.content_fingerprint),
      methodology_version: String(integ.manifest.integration_methodology_version),
      question:
        'In water year 2010, did the monsoon’s rainfall translate into reservoir-storage recovery across Maharashtra’s monitored reservoirs — and how did that stored water deplete through the dry season?',
      finding,
      source_register_ids: sourcesFromIntegration(integ.manifest),
    },
    monitored_reservoirs: reservoirs.map((r) => ({
      place_id: String(r.place_id),
      name: String(r.name),
      basin: String(r.basin ?? ''),
      state: String(r.state),
      uncertainty_class: resClass,
      unit: String(resInd.canonical_unit),
    })),
    known_gaps: (integ.manifest.known_gaps as Record<string, string>) ?? {},
  };
}

// ── Assemble one district draft ───────────────────────────────────────────────────────

function assembleDraft(
  d: Record<string, unknown>,
  indicators: SnapshotIndicator[],
  regional: RegionalContext,
  inputs: PinnedInput[],
  rain: VersionRef,
  res: VersionRef,
  integ: VersionRef,
  anyBlocked: boolean
): DistrictSnapshotDraft {
  const name = String(d.name);
  const dimension_coverage: DimensionStatus[] = DIMENSIONS.map((dim) => dimensionStatus(dim, indicators));

  const sources = buildSources(indicators, res, integ);
  const methodology_references = buildMethodologyRefs(rain, res, integ);
  const known_gaps = mergeGaps(rain.manifest, name);

  return {
    snapshot_schema: SNAPSHOT_SCHEMA,
    builder_methodology_version: BUILDER_METHODOLOGY_VERSION,
    canon_version: CANON_VERSION,
    data_model_version: DATA_MODEL_VERSION,
    stack_version: STACK_VERSION,
    publication: {
      is_publishable: false,
      block_reason: anyBlocked
        ? 'Inherited from the input Dataset Versions (INV-8): DR-0003 unsigned; per-resource GODL license labels unconfirmed. This snapshot is a build/reconcile artifact — it does not publish.'
        : 'Publication gate not yet cleared.',
      note: 'A District Snapshot is publishable only if every input Dataset Version is (M4/INV-8). Both inputs are blocked today, so the snapshot is not for publication and is clearly marked PROVISIONAL.',
    },
    district: {
      place_id: String(d.place_id),
      level: String(d.level),
      name,
      state: String(d.state),
      admin_system: String(d.admin_system),
      boundary_vintage: String(d.boundary_vintage),
      has_geometry: Boolean(d.has_geometry),
      geometry_status: String(d.geometry_status),
      identity_caveat:
        'Provisional place_id: this district is identified by its IMD GRID MODEL name string, not an LGD/Census code. The IMD-name ↔ LGD ↔ Census crosswalk is a deferred GIS deliverable (Source Register §11E).',
      harm_floor_note:
        'District is the finest granularity cleared for this Availability slice (Principle 10 harm floor). No sub-district figure is emitted; a sub-district claim would require a separate harm review.',
    },
    question: `Is ${name} district’s water secure — is there enough, is it safe, does it reach people reliably — and how would we know? (Charter anchor, scoped to this district.)`,
    answers_scope:
      'This snapshot answers only the AVAILABILITY dimension, and within it only the rainfall input (district-resolved) plus regional reservoir context (state scale). Access, quality, reliability, and resilience-governance are not yet ingested — stated as absent, not hidden (Charter Decision Principle 9).',
    dimension_coverage,
    indicators,
    regional_context: regional,
    inputs,
    sources,
    methodology_references,
    provenance_note:
      'Every figure traces to its Source in one action: an observation’s provenance_id + its series.provenance.citation_text name the primary agency (IMD/CWC) at its vintage; the observation_id + dataset_version_id resolve inside that Dataset Version’s observation.parquet / provenance.parquet back to the byte-exact raw snapshot. Provenance terminates at the primary agency, never at the data.gov.in access route (WSA-S-22).',
    known_gaps,
  };
}

function dimensionStatus(dim: (typeof DIMENSIONS)[number], indicators: SnapshotIndicator[]): DimensionStatus {
  if (dim === 'availability') {
    return {
      dimension: dim,
      status: 'district-resolved',
      detail:
        'Rainfall — the availability INPUT — is district-resolved as estimated monthly (coverage-flagged) and daily depth. Reservoir storage — the availability STATE — exists only at the STATE scale (see regional_context): the reservoir→district crosswalk is deferred (DR-0003), so it is not attributed to this district.',
      indicators: indicators.map((i) => i.indicator_id),
    };
  }
  const detail: Record<string, string> = {
    access:
      'No access/service dataset ingested yet (e.g. tap functionality / JJM). "Is the water reaching people safely and reliably?" cannot be answered for this district at trustworthy quality today — an honest "not yet known" (Charter DP9), not a hidden gap.',
    quality: 'No water-quality dataset ingested yet. Whether the water is safe cannot yet be answered for this district.',
    reliability: 'No reliability/continuity dataset ingested yet.',
    'resilience-governance': 'No resilience/governance dataset ingested yet.',
  };
  return { dimension: dim, status: 'absent', detail: detail[dim] ?? 'Not yet ingested.', indicators: [] };
}

function buildSources(indicators: SnapshotIndicator[], res: VersionRef, integ: VersionRef): SourceRef[] {
  const out: SourceRef[] = [];
  const seen = new Set<string>();
  const add = (s: SourceRef): void => {
    const k = `${s.register_id}|${s.role}|${s.scope}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push(s);
    }
  };
  // District-scope sources: from the rainfall series' provenance.
  for (const ind of indicators)
    for (const s of ind.series) {
      for (const id of s.provenance.source_register_ids)
        add({ register_id: id, role: 'source-of-truth', scope: 'district', origin: s.provenance.source_origin, access_route_register_id: s.provenance.access_route_register_id });
      add({ register_id: s.provenance.access_route_register_id, role: 'access-route', scope: 'district', origin: 'data.gov.in Open Government Data Platform (GODL-India) — an access route, never the provenance terminus.' });
    }
  // Regional-scope source: CWC (reservoirs), via the same access route.
  add({ register_id: 'WSA-S-10', role: 'source-of-truth', scope: 'regional', origin: String(res.manifest.source_of_truth), access_route_register_id: 'WSA-S-22' });
  add({ register_id: 'WSA-S-22', role: 'access-route', scope: 'regional', origin: 'data.gov.in Open Government Data Platform (GODL-India) — an access route, never the provenance terminus.' });
  void integ;
  return out;
}

function buildMethodologyRefs(rain: VersionRef, res: VersionRef, integ: VersionRef): MethodologyRef[] {
  return [
    { version: String(rain.manifest.methodology_version), document: 'docs/methodology.md', applies_to: 'district rainfall (estimated — grid→district areal average, M7)' },
    { version: String(res.manifest.methodology_version), document: 'docs/migration-b01-to-b02.md', applies_to: 'reservoir live storage (measured — regional context only)' },
    { version: String(integ.manifest.integration_methodology_version), document: 'docs/integration-strategy.md', applies_to: 'regional availability integration (rainfall × reservoir, state scale)' },
  ];
}

function mergeGaps(rainManifest: Record<string, unknown>, name: string): Record<string, string> {
  const g: Record<string, string> = { ...(rainManifest.known_gaps as Record<string, string>) };
  g.reservoirNotDistrictAttributed = `Reservoir storage is present only at the STATE scale (regional_context), never attributed to ${name} district — the reservoir→district crosswalk is deferred (DR-0003, INV-6).`;
  g.dimensionsAbsent = 'Only the Availability dimension is populated. Access, quality, reliability, and resilience-governance are not yet ingested and are stated as absent (Charter DP9).';
  g.snapshotProvisional = 'The snapshot schema is PROVISIONAL: its exact reader-facing fields will be constrained by the Design Brief (Phase 4), which does not yet exist. Structure, not the facts, may change.';
  return g;
}

// ── small helpers ─────────────────────────────────────────────────────────────────────

function pinDatasetVersion(role: string, name: string, m: Record<string, unknown>, districtResolved: boolean): PinnedInput {
  return {
    role,
    kind: 'dataset-version',
    name,
    version_id: String(m.dataset_version_id),
    content_fingerprint: String(m.content_fingerprint),
    vintage_retrieved_at: String(m.vintage_retrieved_at),
    source_register_ids: sourceIdsFromSourceOfTruth(String(m.source_of_truth)),
    is_publishable: Boolean(m.is_publishable),
    district_resolved: districtResolved,
  };
}

/** Pull the leading register id(s) from a "WSA-S-04 — …" source_of_truth string (for the pinned input row). */
function sourceIdsFromSourceOfTruth(s: string): string[] {
  const m = s.match(/WSA-S-\d+[A-Za-z]?/g);
  return m ? [...new Set(m)] : [];
}

function sourcesFromIntegration(m: Record<string, unknown>): string[] {
  const inputs = (m.inputs as { source_register_ids?: string[] }[]) ?? [];
  const ids = new Set<string>();
  for (const i of inputs) for (const id of i.source_register_ids ?? []) ids.add(id);
  return [...ids].sort();
}

function round6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}
function mean(xs: number[]): number {
  return xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length;
}
function signed(n: number): string {
  const r = round6(n);
  return (r >= 0 ? '+' : '') + r.toFixed(3);
}

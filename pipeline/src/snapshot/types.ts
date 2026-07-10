/**
 * snapshot/types.ts — the shape of a DISTRICT SNAPSHOT (B04).
 *
 * A District Snapshot is the canonical, reader-facing projection of everything the observatory
 * knows about ONE district at a specific set of immutable Dataset Versions. It is the Stage-4
 * reader artifact of `docs/build-pipeline.md` (A8, "per-district JSON") — the contract between the
 * Data Engineer's raw→dataset pipeline (Stages 0–3) and EVERY downstream consumer (frontend, APIs,
 * search, maps, exports). No consumer should need to understand raw datasets or DuckDB internals.
 *
 * It introduces NO new canonical Studio entity. It COMPOSES Observations already minted by the
 * ingestion pipelines (like the integration composes them) and projects them, per Place, into a
 * legible payload. Where a shape is genuinely new — a per-Place reader payload — it is an
 * observatory-local reader artifact anticipated by `build-pipeline.md` (Stage 4 / A8), produced
 * PROVISIONALLY ahead of the Design Brief (Phase 4), which will constrain its exact fields.
 *
 * The invariants it must carry (from the canon, cited so a reviewer can check each):
 *  - D4 / M3  — provenance & uncertainty class travel WITH every figure, unstripped, one-action.
 *  - M5       — two clocks: each fact carries its reference period; the Dataset Version carries vintage.
 *  - M7 / INV-6 — no silent spatial lie: reservoirs (point Places) are NOT attributed to a district;
 *               the reservoir→district crosswalk is deferred (DR-0003), so reservoir storage appears
 *               only as clearly-flagged REGIONAL context, never as a district indicator.
 *  - M4 / INV-7 — the snapshot is immutable and content-addressed; a re-run mints the same id.
 *  - INV-8    — publication is inherited: a snapshot is publishable only if every input is (both false today).
 *  - DM4      — no new global Indicator is coined at the edge; regional aggregates stay derived context.
 *  - N4 / Charter DP9 — a gap is a gap: absent dimensions are stated as absent, not hidden.
 */
import type { UncertaintyClass } from '../lib/canon.ts';

/** One immutable artifact this snapshot is a pure function of (pinned by id + content fingerprint). */
export type PinnedInput = {
  role: string; // 'rainfall' | 'reservoir' | 'integration'
  kind: 'dataset-version' | 'integration-version';
  name: string; // 'district-rainfall' | 'reservoir-storage' | 'rainfall-x-reservoir-availability'
  version_id: string; // 'v1-…' | 'ix1-…'
  content_fingerprint: string; // pins the exact bytes (reproducibility)
  vintage_retrieved_at: string | null; // M5 clock-2 (raw source capture); null for a derived integration
  source_register_ids: string[]; // provenance terminus (IMD / CWC)
  is_publishable: boolean; // both false today (INV-8) — the snapshot inherits the block
  district_resolved: boolean; // true: facts attributed to this district; false: regional-only
};

/** A deduped source reference (the Source Register entry a figure ultimately traces to). */
export type SourceRef = {
  register_id: string; // 'WSA-S-04'
  role: 'source-of-truth' | 'access-route';
  scope: 'district' | 'regional'; // where in this snapshot the source is used
  origin: string; // 'India Meteorological Department (IMD) …'
  access_route_register_id?: string; // 'WSA-S-22' (data.gov.in) — a route, never the terminus
};

/** A methodology the snapshot's figures were derived under (the human-readable spec the pipeline ran). */
export type MethodologyRef = {
  version: string; // 'wsa-methodology-v0.1.0-slice1'
  document: string; // 'docs/methodology.md'
  applies_to: string; // 'district rainfall (estimated)'
};

/**
 * The surfaced end of an Observation's lineage — the parts SHARED by one Indicator Series (source,
 * citation, methodology version, crosswalk, raw roots). The per-fact derivation (which days were
 * summed) is NOT shared — it lives on each observation's `method`.
 */
export type ProvenanceBlock = {
  methodology_version: string;
  crosswalk_id: string | null; // the M7 reclass id where one applies; null when M7 is dormant
  source_register_ids: string[]; // terminates at the primary agency (IMD / CWC)
  access_route_register_id: string; // the aggregator/route (never the terminus)
  source_origin: string;
  raw_snapshot_hashes: string[]; // roots — resolve back to Stage 0 byte-exact snapshots
  citation_text: string; // reader-facing, one-action reference to Source at vintage (Principle 3)
  dataset_version_id: string; // the immutable version the fact lives in (its vintage anchor, M5)
  dataset_content_fingerprint: string;
};

/** One atomic fact, projected for a reader. Self-contained + traceable (D4). */
export type SnapshotObservation = {
  observation_id: string; // resolves in its Dataset Version's observation/provenance parquet
  reference_period: {
    type: string; // 'instant' | 'day' | 'month' | … (global Time-Period types)
    start: string; // YYYY-MM-DD — clock 1: what the value is ABOUT (M5)
    end: string; // == start for an instant
    calendar: string; // declared calendar (never silently mixed — Charter §9)
    water_year: number;
  };
  value: number;
  unit: string; // a number without a unit is not a fact
  uncertainty_class: UncertaintyClass; // on the fact, non-strippable, never strengthened (D4/M3)
  method: string; // the per-fact derivation (Provenance.method) — e.g. "…over 27/30 observed days"
  coverage: { days: number; days_possible: number; fraction: number; is_complete: boolean } | null;
  provenance_id: string; // 1:1 to the Dataset Version's provenance; resolves in-doc to series.provenance
};

/** An ordered sequence of one Indicator's Observations for this Place at one grain (Indicator Series). */
export type IndicatorSeries = {
  grain: string; // 'daily' | 'monthly' — the Variable grain
  variable_name: string; // realizes the Indicator
  reference_period_type: string;
  uncertainty_class: UncertaintyClass; // homogeneous across the series (verified at build)
  uncertainty_basis: string; // WHY this class (the M7 reasoning, etc.)
  provenance: ProvenanceBlock; // the shared lineage; every obs.provenance_id ties back to it
  observation_count: number;
  coverage_summary: {
    observed_periods: number;
    complete_periods: number;
    mean_coverage_fraction: number | null;
    period_span: { start: string; end: string };
  } | null;
  observations: SnapshotObservation[];
};

/** The declared value-reallocating Crosswalk that set a series' class (M7), where one applies. */
export type CrosswalkNote = {
  crosswalk_id: string;
  from_system: string;
  to_system: string;
  method: string;
  reallocates_values: boolean;
  class_effect: string; // 'measured -> estimated (M7)'
  performed_by: string; // upstream vs. in-pipeline
  boundary_vintage: string;
  error_note: string;
};

/** A district-resolved Indicator and all its series for this Place. */
export type SnapshotIndicator = {
  indicator_id: string; // 'rainfall-depth' — a GLOBAL definition (Reference plane)
  name: string;
  definition: string;
  canonical_unit: string;
  uncertainty_semantics: string;
  definition_version: string; // the Indicator definition version the facts bind to
  dataset: string; // the local Dataset that realizes it here
  dataset_version_id: string;
  crosswalk: CrosswalkNote | null; // the M7 reclass, where one applies
  series: IndicatorSeries[];
};

/** The honest status of one Charter water-security dimension for this district. */
export type DimensionStatus = {
  dimension: string; // 'availability' | 'access' | 'quality' | 'reliability' | 'resilience-governance'
  status: 'district-resolved' | 'regional-only' | 'absent';
  detail: string; // plain-language "what we know / how we would know" (Charter DP9)
  indicators: string[]; // district-resolved indicator_ids for this dimension
};

/**
 * Regional (state-scale) availability context — explicitly NOT attributed to this district.
 * Reservoir storage is a point-Place measurement; the reservoir→district crosswalk is deferred
 * (DR-0003), so attributing it to a district would be a silent spatial lie (INV-6). This block
 * carries the state-scale picture and names exactly why it cannot yet be localized — the
 * observatory's "how would we know" made concrete. It REFERENCES the immutable integration by id
 * and fingerprint rather than copying its analysis (no duplication of the source of truth).
 */
export type RegionalContext = {
  note: string; // the non-attribution warning, stated first
  scope: string; // 'state:Maharashtra'
  attributed_to_district: false;
  why_not_district_attributed: string; // the deferred reservoir→district crosswalk (DR-0003)
  integration: {
    integration_version_id: string; // 'ix1-…' — pinned by its immutable content identity
    content_fingerprint: string; // the stable content id (the integration's build-time clock is NOT carried — it is a wall-clock, M5)
    methodology_version: string;
    question: string; // the question the integration answers (neither dataset answers alone)
    finding: string; // a one-line finding, attributed to the pinned integration version
    source_register_ids: string[]; // both sources, at the state scale
  };
  monitored_reservoirs: {
    place_id: string;
    name: string;
    basin: string;
    state: string;
    uncertainty_class: UncertaintyClass; // 'measured' (gauge, no reallocation)
    unit: string; // 'BCM'
  }[];
  known_gaps: Record<string, string>;
};

/** The complete District Snapshot — the canonical reader-facing artifact for one district. */
export type DistrictSnapshot = {
  // ── identity & provenance of the snapshot itself ────────────────────────────────
  snapshot_schema: string; // 'wsa-district-snapshot/v1 (PROVISIONAL — pre Design Brief)'
  snapshot_id: string; // deterministic per district (content-addressed; no wall-clock)
  generated_at: string; // build vintage (M5 clock-2) — stamped at mint, NOT in the fingerprint
  builder_methodology_version: string;
  canon_version: string;
  data_model_version: string;
  stack_version: string;

  // ── publication gate (inherited from inputs — INV-8) ────────────────────────────
  publication: { is_publishable: false; block_reason: string; note: string };

  // ── the district (District metadata) ────────────────────────────────────────────
  district: {
    place_id: string;
    level: string; // 'admin-2'
    name: string;
    state: string;
    admin_system: string;
    boundary_vintage: string;
    has_geometry: boolean;
    geometry_status: string;
    identity_caveat: string; // provisional place_id (IMD name, not LGD/Census)
    harm_floor_note: string; // district cleared for the slice; sub-district not (Principle 10)
  };

  // ── what this snapshot answers, and honestly what it does not ────────────────────
  question: string; // the Charter anchor, scoped to this district
  answers_scope: string; // which slice of the anchor this snapshot covers
  dimension_coverage: DimensionStatus[]; // all five Charter dimensions, honest status each

  // ── the evidence ────────────────────────────────────────────────────────────────
  indicators: SnapshotIndicator[]; // district-resolved indicators (rainfall)
  regional_context: RegionalContext; // reservoir/integration — flagged as NOT district facts

  // ── the receipts (Available datasets, Sources, Methodology, Provenance) ──────────
  inputs: PinnedInput[];
  sources: SourceRef[];
  methodology_references: MethodologyRef[];
  provenance_note: string; // how to trace any figure home in one action
  known_gaps: Record<string, string>; // merged district-relevant gaps
};

/** What build() produces per district BEFORE ids/vintage are stamped (mint() finalizes them). */
export type DistrictSnapshotDraft = Omit<DistrictSnapshot, 'snapshot_id' | 'generated_at'>;

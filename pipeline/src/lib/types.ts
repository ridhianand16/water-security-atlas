/**
 * types.ts — the canonical entity shapes that flow between pipeline stages.
 *
 * These mirror the canonical entities of data-model.md (Observation, Provenance,
 * Variable, Place, Crosswalk, Dataset Version). They are DATASET-NEUTRAL: rainfall and
 * reservoir Observations are the same shape; only their values differ. Each stage reads
 * its input artifact from disk and writes its output artifact; these types are the
 * in-memory contract.
 *
 * B02 changes (each justified by the second dataset, none altering the canonical model):
 *  - `reference_period_type` widened from the rainfall union 'day'|'month' to the canon's
 *    global PeriodType set (data-model.md, Time Period) — reservoir storage is an 'instant'.
 *  - Provenance.crosswalk_id made optional — a measured point reading (reservoir) passes
 *    through NO value-reallocating crosswalk, so it has none (M7 simply does not fire).
 *  - RetrievalManifest.as_of_scope generalized to a free scope object — each dataset
 *    describes its own slice (districts/years vs reservoirs/months). The manifest is not
 *    part of the Dataset Version fingerprint (M5: vintage lives here, not in the id).
 */
import type { PeriodType, UncertaintyClass } from './canon.ts';

/** Stage 0 — the retrieval manifest (root of every provenance chain). Key redacted. */
export type RetrievalManifest = {
  source_register_id: string; // e.g. 'WSA-S-04' (IMD) | 'WSA-S-10' (CWC)
  access_route_register_id: string; // 'WSA-S-22' (data.gov.in — route, not terminus)
  origin: string; // primary agency (IMD / CWC ...)
  agency_label_in_data: string; // 'IMD GRID MODEL' | 'CWC'
  resource_ids: string[]; // data.gov.in resource UUID(s) — one (IMD) or many (CWC monthly)
  request_urls_redacted: string[]; // URLs with api-key=***REDACTED***
  retrieved_at: string; // ISO — the VINTAGE / knowledge-time clock (M5)
  as_of_scope: Record<string, unknown>; // dataset-declared slice (generic; not in the id)
  raw_snapshot_sha256: string; // content address of the byte-exact snapshot
  raw_record_count: number;
  license_as_observed: string; // GODL label unconfirmed → INV-8
  format: string; // 'application/json (data.gov.in datastore)'
  byte_size: number;
  notes: string[];
};

/** Stage 2 — the atomic fact (data-model.md, Observation). Dataset-neutral. */
export type Observation = {
  observation_id: string;
  dataset: string;
  variable_name: string; // realizes an Indicator
  indicator_id: string;
  place_id: string;
  place_level: string; // 'admin-2' (district) | 'point' (reservoir) — from Geography ranks
  boundary_vintage: string; // a boundary vintage, or an explicit n/a for a point Place
  reference_period_type: PeriodType;
  reference_period_start: string; // YYYY-MM-DD
  reference_period_end: string; // YYYY-MM-DD
  calendar: string;
  value: number;
  unit: string;
  uncertainty_class: UncertaintyClass;
  uncertainty_basis: string; // why this class (M7 reasoning)
  coverage_days: number; // observed units contributing
  coverage_days_possible: number; // units in the reference period
  coverage_fraction: number; // observed / possible
  is_complete: boolean;
  provenance_id: string;
  source_of_truth: string;
  water_year: number;
};

/** The identity + display fields of an Observation, BEFORE ids are minted (Stage 2 core). */
export type ObservationCore = Omit<Observation, 'observation_id' | 'provenance_id'>;

/** Stage 2 — the derivation lineage (data-model.md, Provenance). One per Observation. */
export type Provenance = {
  provenance_id: string;
  observation_id: string;
  method: string;
  methodology_version: string;
  crosswalk_id: string | null; // null when no value-reallocating crosswalk applies (M7 dormant)
  raw_snapshot_hashes: string[]; // roots — resolve back to Stage 0
  source_register_ids: string[]; // ['WSA-S-04'] | ['WSA-S-10']
  access_route_register_id: string; // 'WSA-S-22'
  source_origin: string;
  citation_text: string; // the reader-facing, one-action reference (surfaced end)
  canon_version: string;
  data_model_version: string;
  stack_version: string;
};

/** The dataset-wide provenance facts an emit() stamps onto every Observation's lineage. */
export type ProvenanceTemplate = {
  methodology_version: string;
  crosswalk_id: string | null;
  raw_snapshot_hashes: string[];
  source_register_ids: string[];
  access_route_register_id: string;
  source_origin: string;
  citation_text: string;
};

/** Stage 2 — a declared Crosswalk (data-model.md, Crosswalk). 0..1 per dataset in this slice. */
export type Crosswalk = {
  crosswalk_id: string;
  from_system: string;
  to_system: string;
  method: string;
  weight_basis: string;
  reallocates_values: boolean;
  class_effect: string; // 'measured -> estimated (M7)'
  performed_by: string; // upstream vs. in-pipeline
  boundary_vintage: string;
  error_note: string;
};

/** The full set of canonical tables Stage 2 produces and Stage 3 mints. Dataset-neutral. */
export type ReconcileResult = {
  observations: Observation[];
  provenance: Provenance[];
  crosswalk?: Crosswalk; // present for rainfall (reallocation); absent for reservoir (measured)
  reconciliationNotes: string[]; // stated reasoning for dedup/conflict handling
};

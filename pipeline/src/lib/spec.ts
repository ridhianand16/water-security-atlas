/**
 * spec.ts — the Dataset Spec: the ONE abstraction the second dataset (B02) demanded.
 *
 * B01 fused a generic pipeline with IMD-rainfall specifics. B02 (CWC reservoirs) showed
 * which parts are genuinely generic (acquisition mechanics, snapshotting, content-addressing,
 * checksums, the Observation/Provenance construction, Dataset-Version minting, the VP gates)
 * and which are genuinely dataset-specific (which resource, which fields, which derivation,
 * which uncertainty class, which places, which indicator). The generic parts became the
 * engine in `lib/*`; the specific parts are named here and supplied by each dataset under
 * `datasets/<name>/spec.ts`.
 *
 * A DatasetSpec is a plugin. The engine runs Stages 0→3 identically for every spec:
 *   acquire → parse → reconcile → mint. The spec provides only the dataset's differences.
 *
 * Guiding rule (this session): every field below exists because rainfall and reservoir
 * genuinely differ on it. Nothing is generalized speculatively (technology.md T6).
 */
import type { ColumnDef, Duck } from './duck.ts';
import type {
  Crosswalk,
  Observation,
  ObservationCore,
  ProvenanceTemplate,
  RetrievalManifest,
} from './types.ts';

// ── Stage 0 · acquisition ─────────────────────────────────────────────────────────
/** One fetch target on the data.gov.in datastore: a resource + a filter set. */
export type AcquireTask = {
  resourceId: string; // data.gov.in resource UUID (one for IMD; one-per-month for CWC)
  filters: Record<string, string>; // datastore filters[...] applied to the resource
  label: string; // human label for logging
};

export type AcquisitionPlan = {
  tasks: AcquireTask[];
  pageLimit: number;
  scope: Record<string, unknown>; // → manifest.as_of_scope (dataset-declared slice)
  manifest: {
    source_register_id: string;
    access_route_register_id: string;
    origin: string;
    agency_label_in_data: string;
    resource_ids: string[];
    license_as_observed: string;
    format: string;
    notes: string[];
  };
};

// ── Stage 2 · reconcile ─────────────────────────────────────────────────────────────
export type DeriveContext = {
  duck: Duck;
  stagingPath: string;
  snapshotSha: string;
  manifest: RetrievalManifest;
};

export type DeriveResult = {
  /** The derived facts, minus their ids — the engine mints ids and provenance (emit()). */
  emissions: { core: ObservationCore; method: string }[];
  provenanceTemplate: ProvenanceTemplate; // the dataset-wide lineage stamped on each fact
  crosswalk?: Crosswalk; // present only when a value-reallocating crosswalk was applied (M7)
  reconciliationNotes: string[];
};

// ── Stage 3 · mint (reference plane + dims + version metadata) ───────────────────────
export type DimTable = {
  table: string;
  file: string; // e.g. 'dim_indicator.parquet'
  columns: ColumnDef[];
  rows: Record<string, unknown>[];
};

export type DatasetVersionMeta = {
  is_publishable: boolean;
  publication_block_reason: string;
  known_gaps: Record<string, string>;
};

// ── The spec ────────────────────────────────────────────────────────────────────────
export type DatasetSpec = {
  // identity
  datasetName: string; // 'district-rainfall' | 'reservoir-storage'
  sourceSlug: string; // 'imd-rainfall-godl' | 'cwc-reservoir-godl'
  methodologyVersion: string; // per-slice; part of every observation id + the version fingerprint

  // Stage 0 — acquire
  acquisitionPlan(apiKey: string): AcquisitionPlan;

  // Stage 1 — parse & stage
  stagingTable: string;
  stagingFilePrefix: string;
  stagingColumns: ColumnDef[];
  mapRow(raw: Record<string, unknown>, snapshotSha: string): Record<string, unknown>;
  /** VP1 structural problems for one parsed row (empty array = ok). */
  vp1(row: Record<string, unknown>, index: number): string[];

  // Stage 2 — reconcile & derive (derivation is dataset-owned; emit + VP2 core + M7 are shared)
  derive(ctx: DeriveContext): Promise<DeriveResult>;
  /** Extra dataset-specific semantic checks; throw to halt (VP2). Optional. */
  vp2Extra?(observations: Observation[]): void;

  // Stage 3 — mint (reference plane, dims, version metadata, data dictionary)
  dims(): DimTable[]; // dim_indicator, dim_variable, dim_place (crosswalk handled by engine)
  datasetVersionMeta: DatasetVersionMeta;
  writeDataDictionary(dir: string, versionId: string, observations: Observation[]): void;
};

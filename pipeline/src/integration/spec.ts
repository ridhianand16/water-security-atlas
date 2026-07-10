/**
 * integration/spec.ts — the IntegrationSpec: the ONE abstraction that separates the reusable
 * cross-dataset integration ENGINE from an observatory's DOMAIN logic.
 *
 * This mirrors `lib/spec.ts` (the DatasetSpec that separated the ingestion engine from a dataset's
 * specifics). The engine (`integration/build.ts`) orchestrates the domain-agnostic workflow —
 * **load** the immutable input Dataset Versions, **integrate** (delegated to the spec), **validate**
 * with the shared canonical gates, **generate** the content-addressed artifact, and **write** it —
 * for ANY spec. Everything an integration knows about its subject — which datasets it pins, how it
 * composes their Observations, the cell/provenance shape, the citation text, the narrative and the
 * gaps — lives in an observatory module that implements this interface (e.g.
 * `observatory/availability-view.ts`).
 *
 * Guiding rule (mirrors the DatasetSpec discipline, technology.md T6): every field here exists
 * because the ENGINE genuinely needs it to run an integration it knows nothing about. Nothing is
 * generalized speculatively; a second, structurally different integration is what would justify
 * widening this contract.
 */
import type { UncertaintyClass } from '../lib/canon.ts';
import type { ColumnDef, Duck } from '../lib/duck.ts';

/** One pinned immutable input the integration is a pure function of (part of the fingerprint). */
export type IntegrationInput = {
  role: string; // the spec's name for this side of the join ('rainfall' | 'reservoir' | …)
  dataset: string; // the Dataset name ('district-rainfall' | …)
  dataset_version_id: string; // 'v1-…' — the immutable version consumed
  content_fingerprint: string; // pins the exact bytes (reproducibility)
  vintage_retrieved_at: string; // that version's M5 clock-2 (when its raw source was captured)
  source_register_ids: string[]; // the provenance terminus (IMD / CWC …)
  is_publishable: boolean; // the integration inherits the weakest input's publication floor (INV-8)
};

/** A loaded input: a pinned input plus the on-disk location the engine resolved it to. */
export type LoadedInput = IntegrationInput & { dir: string };

/** What the engine hands the spec's `compose()`: the loaded inputs + DuckDB views over each side. */
export type ComposeContext = {
  duck: Duck;
  inputs: LoadedInput[];
  /** The loaded input for a role (throws if the spec declared a role it did not load). */
  byRole(role: string): LoadedInput;
  /** The DuckDB view name over a role's `observation.parquet` (e.g. `rainfall_obs`). */
  obs(role: string): string;
  /** The DuckDB view name over a role's `provenance.parquet` (e.g. `rainfall_prov`). */
  prov(role: string): string;
};

/** What a spec's `compose()` returns: the composed rows + the stated reasoning and gaps. */
export type ComposeResult = {
  cells: Record<string, unknown>[]; // the integrated cells (domain-shaped; engine treats as opaque)
  provenance: Record<string, unknown>[]; // one composed Provenance per cell (carries provenance_id)
  notes: string[]; // the stated integration reasoning (analogue of reconciliationNotes)
  knownGaps: Record<string, string>;
};

/** What the engine's build produces and its mint freezes. */
export type IntegrationResult = {
  cells: Record<string, unknown>[];
  provenance: Record<string, unknown>[];
  inputs: IntegrationInput[]; // the pinned inputs (without their on-disk dirs — part of the fingerprint)
  integrationNotes: string[];
  knownGaps: Record<string, string>;
};

/**
 * The domain contract an observatory implements to define one integration. The engine calls these;
 * it never contains a domain concept of its own.
 */
export type IntegrationSpec = {
  // identity
  integrationName: string; // 'rainfall-x-reservoir-availability'
  integrationMethodologyVersion: string; // part of the content fingerprint

  // which immutable Dataset Versions to pin (resolved to their latest version by the engine)
  inputs: { role: string; dataset: string }[];

  // the durable Parquet schemas of the (domain-shaped) cells and their provenance
  cellColumns: ColumnDef[];
  provenanceColumns: ColumnDef[];

  // integrate — the composition itself (the integration Methodology, executed)
  compose(ctx: ComposeContext): Promise<ComposeResult>;

  // validate — the domain hooks the shared gates need:
  /** The present + combined uncertainty classes of a cell, for the generic weakest-class gate (M3). */
  cellClasses(cell: Record<string, unknown>): { present: UncertaintyClass[]; combined: UncertaintyClass | null };
  /** An optional extra semantic gate; throw to halt the mint (VP). */
  vpExtra?(cells: Record<string, unknown>[], provenance: Record<string, unknown>[]): void;
  /** The reproducibility round-trip (INV-7): assert the written cells survive Parquet byte-stably. */
  verifyRoundTrip(duck: Duck, cellsParquetPath: string, cells: Record<string, unknown>[]): Promise<void>;

  // generate/write — the domain narrative the manifest and dictionary carry
  manifest: {
    join_strategy: string;
    uncertainty_rule: string;
    spatial_frame: string;
    publication_block_reason: string;
  };
  writeDataDictionary(dir: string, versionId: string, cells: Record<string, unknown>[]): void;
};

/**
 * Stage 3 — MINT DATASET VERSION (build-pipeline.md §3, Stage 3; VP3). DATASET-NEUTRAL ENGINE.
 *
 * Freeze the validated facts into an immutable, dated, CONTENT-ADDRESSED unit — the durable
 * source-of-truth store and the versioning atom of the whole model (M4: change mints, never
 * mutates). The Observation and Provenance Parquet schemas are CANONICAL (identical for every
 * dataset); the reference-plane dims, the optional Crosswalk table, and the data dictionary are
 * supplied by the spec.
 *
 * The version id is a pure function of the deterministic data (no wall-clock), so a re-run on
 * the same snapshot mints the SAME id (idempotent; INV-7). The vintage (M5 clock 2) lives in the
 * manifest, which may legitimately vary. The fingerprint payload is kept EXACTLY as B01 minted it
 * — `{observations, provenance, crosswalk, methodology_version}` — so IMD's id is preserved
 * byte-for-byte; a dataset with no reallocating crosswalk simply carries `crosswalk = undefined`,
 * which drops from the fingerprint (a measured dataset is not forced to invent a crosswalk).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CANON_VERSION, DATA_MODEL_VERSION, PATHS, STACK_VERSION } from '../lib/canon.ts';
import { Duck, lit, type ColumnDef } from '../lib/duck.ts';
import { sha256Text, stableStringify } from '../lib/hash.ts';
import type { DatasetSpec } from '../lib/spec.ts';
import type { Observation, ReconcileResult, RetrievalManifest } from '../lib/types.ts';

/** CANONICAL Observation schema (data-model.md, Observation) — identical for every dataset. */
const OBS_COLS: ColumnDef[] = [
  { name: 'observation_id', type: 'VARCHAR', encode: (r) => lit.str(r.observation_id as string) },
  { name: 'dataset', type: 'VARCHAR', encode: (r) => lit.str(r.dataset as string) },
  { name: 'variable_name', type: 'VARCHAR', encode: (r) => lit.str(r.variable_name as string) },
  { name: 'indicator_id', type: 'VARCHAR', encode: (r) => lit.str(r.indicator_id as string) },
  { name: 'place_id', type: 'VARCHAR', encode: (r) => lit.str(r.place_id as string) },
  { name: 'place_level', type: 'VARCHAR', encode: (r) => lit.str(r.place_level as string) },
  { name: 'boundary_vintage', type: 'VARCHAR', encode: (r) => lit.str(r.boundary_vintage as string) },
  { name: 'reference_period_type', type: 'VARCHAR', encode: (r) => lit.str(r.reference_period_type as string) },
  { name: 'reference_period_start', type: 'DATE', encode: (r) => lit.date(r.reference_period_start as string) },
  { name: 'reference_period_end', type: 'DATE', encode: (r) => lit.date(r.reference_period_end as string) },
  { name: 'calendar', type: 'VARCHAR', encode: (r) => lit.str(r.calendar as string) },
  { name: 'value', type: 'DOUBLE', encode: (r) => lit.dbl(r.value as number) },
  { name: 'unit', type: 'VARCHAR', encode: (r) => lit.str(r.unit as string) },
  { name: 'uncertainty_class', type: 'VARCHAR', encode: (r) => lit.str(r.uncertainty_class as string) },
  { name: 'uncertainty_basis', type: 'VARCHAR', encode: (r) => lit.str(r.uncertainty_basis as string) },
  { name: 'coverage_days', type: 'INTEGER', encode: (r) => lit.int(r.coverage_days as number) },
  { name: 'coverage_days_possible', type: 'INTEGER', encode: (r) => lit.int(r.coverage_days_possible as number) },
  { name: 'coverage_fraction', type: 'DOUBLE', encode: (r) => lit.dbl(r.coverage_fraction as number) },
  { name: 'is_complete', type: 'BOOLEAN', encode: (r) => lit.bool(r.is_complete as boolean) },
  { name: 'provenance_id', type: 'VARCHAR', encode: (r) => lit.str(r.provenance_id as string) },
  { name: 'source_of_truth', type: 'VARCHAR', encode: (r) => lit.str(r.source_of_truth as string) },
  { name: 'water_year', type: 'INTEGER', encode: (r) => lit.int(r.water_year as number) },
];

/** CANONICAL Provenance schema (data-model.md, Provenance) — crosswalk_id nullable (M7 may be dormant). */
const PROV_COLS: ColumnDef[] = [
  { name: 'provenance_id', type: 'VARCHAR', encode: (r) => lit.str(r.provenance_id as string) },
  { name: 'observation_id', type: 'VARCHAR', encode: (r) => lit.str(r.observation_id as string) },
  { name: 'method', type: 'VARCHAR', encode: (r) => lit.str(r.method as string) },
  { name: 'methodology_version', type: 'VARCHAR', encode: (r) => lit.str(r.methodology_version as string) },
  { name: 'crosswalk_id', type: 'VARCHAR', encode: (r) => lit.str((r.crosswalk_id as string | null) ?? null) },
  { name: 'raw_snapshot_hashes', type: 'VARCHAR[]', encode: (r) => lit.strList(r.raw_snapshot_hashes as string[]) },
  { name: 'source_register_ids', type: 'VARCHAR[]', encode: (r) => lit.strList(r.source_register_ids as string[]) },
  { name: 'access_route_register_id', type: 'VARCHAR', encode: (r) => lit.str(r.access_route_register_id as string) },
  { name: 'source_origin', type: 'VARCHAR', encode: (r) => lit.str(r.source_origin as string) },
  { name: 'citation_text', type: 'VARCHAR', encode: (r) => lit.str(r.citation_text as string) },
  { name: 'canon_version', type: 'VARCHAR', encode: (r) => lit.str(r.canon_version as string) },
  { name: 'data_model_version', type: 'VARCHAR', encode: (r) => lit.str(r.data_model_version as string) },
  { name: 'stack_version', type: 'VARCHAR', encode: (r) => lit.str(r.stack_version as string) },
];

/** CANONICAL Crosswalk schema (data-model.md, Crosswalk) — written only when one applies. */
const XWALK_COLS: ColumnDef[] = [
  { name: 'crosswalk_id', type: 'VARCHAR', encode: (r) => lit.str(r.crosswalk_id as string) },
  { name: 'from_system', type: 'VARCHAR', encode: (r) => lit.str(r.from_system as string) },
  { name: 'to_system', type: 'VARCHAR', encode: (r) => lit.str(r.to_system as string) },
  { name: 'method', type: 'VARCHAR', encode: (r) => lit.str(r.method as string) },
  { name: 'weight_basis', type: 'VARCHAR', encode: (r) => lit.str(r.weight_basis as string) },
  { name: 'reallocates_values', type: 'BOOLEAN', encode: (r) => lit.bool(r.reallocates_values as boolean) },
  { name: 'class_effect', type: 'VARCHAR', encode: (r) => lit.str(r.class_effect as string) },
  { name: 'performed_by', type: 'VARCHAR', encode: (r) => lit.str(r.performed_by as string) },
  { name: 'boundary_vintage', type: 'VARCHAR', encode: (r) => lit.str(r.boundary_vintage as string) },
  { name: 'error_note', type: 'VARCHAR', encode: (r) => lit.str(r.error_note as string) },
];

/** A canonical projection of Observations used for the reproducibility round-trip (VP3). */
function rowDigest(rows: { observation_id: string; value: string; cls: string; s: string; e: string }[]): string {
  const sorted = [...rows].sort((a, b) => a.observation_id.localeCompare(b.observation_id));
  return sha256Text(sorted.map((r) => `${r.observation_id}|${r.value}|${r.cls}|${r.s}|${r.e}`).join('\n'));
}

export type MintResult = { versionId: string; versionDir: string; observationCount: number; contentFingerprint: string };

export async function mint(spec: DatasetSpec, rec: ReconcileResult, manifest: RetrievalManifest): Promise<MintResult> {
  const observations = [...rec.observations].sort((a, b) => a.observation_id.localeCompare(b.observation_id));
  const provenance = [...rec.provenance].sort((a, b) => a.provenance_id.localeCompare(b.provenance_id));

  // ── Content-address the Dataset Version (pure function of the data; no wall-clock).
  //    Payload shape is EXACTLY B01's, so IMD's id is preserved; `crosswalk` drops when absent.
  const fingerprint = sha256Text(
    stableStringify({ observations, provenance, crosswalk: rec.crosswalk, methodology_version: spec.methodologyVersion })
  );
  const versionId = 'v1-' + fingerprint.slice(0, 12);
  const versionDir = join(PATHS.datasets, spec.datasetName, versionId);
  mkdirSync(versionDir, { recursive: true });

  const duck = await Duck.open();
  await duck.createTable('obs', OBS_COLS, observations as unknown as Record<string, unknown>[]);
  await duck.createTable('prov', PROV_COLS, provenance as unknown as Record<string, unknown>[]);
  await duck.copyToParquet('obs', join(versionDir, 'observation.parquet'));
  await duck.copyToParquet('prov', join(versionDir, 'provenance.parquet'));

  // Reference-plane + spatial dims (spec-supplied: dim_indicator, dim_variable, dim_place).
  for (const dim of spec.dims()) {
    await duck.createTable(dim.table, dim.columns, dim.rows);
    await duck.copyToParquet(dim.table, join(versionDir, dim.file));
  }

  // The declared Crosswalk — only when one was applied (rainfall yes, reservoir no).
  if (rec.crosswalk) {
    await duck.createTable('crosswalk', XWALK_COLS, [{ ...rec.crosswalk }]);
    await duck.copyToParquet('crosswalk', join(versionDir, 'crosswalk.parquet'));
  }

  // ── VP3: reproducibility round-trip (INV-7) ────────────────────────────────────
  const inMemDigest = rowDigest(
    observations.map((o) => ({
      observation_id: o.observation_id,
      value: (o.value as number).toFixed(6),
      cls: o.uncertainty_class,
      s: o.reference_period_start,
      e: o.reference_period_end,
    }))
  );
  const readBack = (await duck.all(
    `SELECT observation_id,
            printf('%.6f', value) AS value,
            uncertainty_class AS cls,
            strftime(reference_period_start,'%Y-%m-%d') AS s,
            strftime(reference_period_end,'%Y-%m-%d')   AS e
     FROM read_parquet('${join(versionDir, 'observation.parquet').replace(/'/g, "''")}')`
  )) as { observation_id: string; value: string; cls: string; s: string; e: string }[];
  if (inMemDigest !== rowDigest(readBack))
    throw new Error(`VP3 FAILED (INV-7): Observations did not round-trip through Parquet deterministically.`);
  // Two clocks present (INV-4): reference period on every row + vintage in the manifest.
  const missingClock = observations.filter((o) => !o.reference_period_start || !o.reference_period_end);
  if (missingClock.length > 0) throw new Error(`VP3 FAILED (INV-4): ${missingClock.length} observations missing a reference period.`);
  await duck.close();

  // ── Dataset Version manifest (carries the vintage clock + versions + gaps) ──────
  const versionManifest = {
    dataset: spec.datasetName,
    dataset_version_id: versionId,
    content_fingerprint: fingerprint,
    build_timestamp: new Date().toISOString(), // knowledge-time clock (M5) — may vary; not in the fingerprint
    vintage_retrieved_at: manifest.retrieved_at, // when the raw source was captured
    methodology_version: spec.methodologyVersion,
    canon_version: CANON_VERSION,
    data_model_version: DATA_MODEL_VERSION,
    stack_version: STACK_VERSION,
    observation_count: observations.length,
    source_of_truth: `${manifest.source_register_id} — ${manifest.origin}`,
    access_route: `${manifest.access_route_register_id} — ${manifest.notes[0] ?? ''}`,
    is_publishable: spec.datasetVersionMeta.is_publishable,
    publication_block_reason: spec.datasetVersionMeta.publication_block_reason,
    reconciliation_notes: rec.reconciliationNotes,
    known_gaps: spec.datasetVersionMeta.known_gaps,
    raw_snapshot_sha256: manifest.raw_snapshot_sha256,
  };
  writeFileSync(join(versionDir, 'dataset-version-manifest.json'), JSON.stringify(versionManifest, null, 2));
  spec.writeDataDictionary(versionDir, versionId, observations as Observation[]);

  console.log(`[stage3] VP3 passed. minted immutable Dataset Version ${spec.datasetName}/${versionId} (${observations.length} observations) → ${versionDir}`);
  return { versionId, versionDir, observationCount: observations.length, contentFingerprint: fingerprint };
}

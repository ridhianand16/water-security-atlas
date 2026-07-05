/**
 * Stage 2 — RECONCILE & DERIVE = the Methodology, executed (build-pipeline.md §3, Stage 2).
 * DATASET-NEUTRAL ENGINE + shared emit()/VP2.
 *
 * The hard analytical work so the reader doesn't have to (Principle 5). The DERIVATION is
 * dataset-owned (rainfall: daily dedup + monthly accumulation; reservoir: daily storage +
 * coverage) and lives in spec.derive — the SQL and the honest grains genuinely differ. But
 * everything AROUND the derivation is shared and identical for every dataset:
 *
 *   - emit(): mint each fact's deterministic Observation id + Provenance from the derived
 *     core + the dataset's provenance template. Provenance is generated MECHANICALLY (T4).
 *   - VP2 core: unit + class-in-taxonomy + resolvable provenance + coverage sanity, per fact.
 *   - INV-3 / M7, stated generally: any fact that PASSED THROUGH a value-reallocating
 *     crosswalk may not remain 'measured'. This is the exact B01 rainfall check, now written
 *     so it fires for rainfall (all facts crossed the crosswalk) and is correctly dormant for
 *     reservoirs (a measured point reading crosses no crosswalk — M7 never triggers).
 */
import { CANON_VERSION, DATA_MODEL_VERSION, STACK_VERSION, UNCERTAINTY_CLASSES, PERIOD_TYPES } from '../lib/canon.ts';
import { Duck } from '../lib/duck.ts';
import { observationId, shortHash } from '../lib/hash.ts';
import type { DatasetSpec } from '../lib/spec.ts';
import type { Observation, ObservationCore, Provenance, ProvenanceTemplate, ReconcileResult } from '../lib/types.ts';

/** Shared emit: derive-core → (Observation, Provenance) with deterministic, wall-clock-free ids. */
function emit(
  core: ObservationCore,
  method: string,
  template: ProvenanceTemplate,
  methodologyVersion: string
): { observation: Observation; provenance: Provenance } {
  const observation_id = observationId({
    variable_name: core.variable_name,
    place_id: core.place_id,
    boundary_vintage: core.boundary_vintage,
    reference_period_type: core.reference_period_type,
    reference_period_start: core.reference_period_start,
    reference_period_end: core.reference_period_end,
    methodology_version: methodologyVersion,
  });
  const provenance_id = shortHash('prov|' + observation_id, 'prov');
  return {
    observation: { ...core, observation_id, provenance_id },
    provenance: {
      provenance_id,
      observation_id,
      method,
      methodology_version: template.methodology_version,
      crosswalk_id: template.crosswalk_id,
      raw_snapshot_hashes: template.raw_snapshot_hashes,
      source_register_ids: template.source_register_ids,
      access_route_register_id: template.access_route_register_id,
      source_origin: template.source_origin,
      citation_text: template.citation_text,
      canon_version: CANON_VERSION,
      data_model_version: DATA_MODEL_VERSION,
      stack_version: STACK_VERSION,
    },
  };
}

export async function reconcile(
  spec: DatasetSpec,
  stagingPath: string,
  snapshotSha: string,
  manifest: import('../lib/types.ts').RetrievalManifest
): Promise<ReconcileResult> {
  const duck = await Duck.open();
  const derived = await spec.derive({ duck, stagingPath, snapshotSha, manifest });
  await duck.close();

  // ── Assemble canonical Observations + Provenance (shared emit) ─────────────────
  const observations: Observation[] = [];
  const provenance: Provenance[] = [];
  for (const { core, method } of derived.emissions) {
    const { observation, provenance: prov } = emit(core, method, derived.provenanceTemplate, spec.methodologyVersion);
    observations.push(observation);
    provenance.push(prov);
  }

  // ── VP2 core: the mechanical gate every Observation must pass (T4) ─────────────
  const provById = new Map(provenance.map((p) => [p.provenance_id, p]));
  for (const o of observations) {
    if (!o.unit) throw new Error(`VP2 FAILED: observation ${o.observation_id} has no unit (INV-1).`);
    if (!UNCERTAINTY_CLASSES.includes(o.uncertainty_class))
      throw new Error(`VP2 FAILED: observation ${o.observation_id} class "${o.uncertainty_class}" not in frozen taxonomy (N1).`);
    if (!PERIOD_TYPES.includes(o.reference_period_type))
      throw new Error(`VP2 FAILED: observation ${o.observation_id} period type "${o.reference_period_type}" not a canonical Time-Period type.`);
    const p = provById.get(o.provenance_id);
    if (!p || p.source_register_ids.length === 0 || p.raw_snapshot_hashes.length === 0)
      throw new Error(`VP2 FAILED: observation ${o.observation_id} has no resolvable provenance (INV-2).`);
    if (o.coverage_fraction > 1 || o.coverage_days < 1)
      throw new Error(`VP2 FAILED: observation ${o.observation_id} has impossible coverage.`);
  }

  // ── INV-3 / M7 stated generally: a fact that passed a value-reallocating crosswalk may
  //    not remain 'measured'. Fires for rainfall (all facts crossed the crosswalk); dormant
  //    for reservoirs (measured point readings cross no crosswalk). ────────────────
  if (derived.crosswalk?.reallocates_values) {
    const xid = derived.crosswalk.crosswalk_id;
    const offenders = observations.filter(
      (o) => provById.get(o.provenance_id)?.crosswalk_id === xid && o.uncertainty_class === 'measured'
    );
    if (offenders.length > 0)
      throw new Error(`VP2 FAILED (INV-3/M7): ${offenders.length} observations still 'measured' after a value-reallocating crosswalk.`);
  }

  // ── Dataset-specific semantic checks (optional; throw to halt) ──────────────────
  spec.vp2Extra?.(observations);

  console.log(`[stage2] VP2 passed. ${observations.length} observations (${spec.datasetName}).`);
  return { observations, provenance, crosswalk: derived.crosswalk, reconciliationNotes: derived.reconciliationNotes };
}

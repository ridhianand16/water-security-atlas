/**
 * integration/build.ts — the reusable cross-dataset integration ENGINE (domain-agnostic).
 *
 * This orchestrates the whole integration workflow for ANY `IntegrationSpec` and contains no domain
 * concept of its own:
 *   • LOAD      — resolve + pin each input's latest immutable Dataset Version, open DuckDB views.
 *   • INTEGRATE — delegate the composition to `spec.compose()` (the observatory's domain logic).
 *   • VALIDATE  — run the shared canonical gates: 1:1 cell↔provenance, the weakest-class rule (M3),
 *                 the spec's extra gate, and the reproducibility round-trip (INV-7).
 *   • GENERATE  — content-address the result (a pure function of the pinned inputs + composition;
 *                 no wall-clock, so a re-run mints the same id — INV-7 / M4).
 *   • WRITE     — freeze the immutable artifact: cells + provenance Parquet, manifest, data dictionary.
 *
 * All Water Security Atlas specifics — the Availability View, the rainfall/reservoir join, the
 * water-year semantics, the citation text, the narrative, and the gaps — live in an observatory
 * module (`observatory/availability-view.ts`) that implements `IntegrationSpec`. The engine reuses the
 * ingestion primitives (Duck, hash, canon) and touches neither dataset spec nor Stages 0–3.
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CANON_VERSION, DATA_MODEL_VERSION, PATHS, STACK_VERSION, UNCERTAINTY_CLASSES, type UncertaintyClass } from '../lib/canon.ts';
import { Duck } from '../lib/duck.ts';
import { sha256Text, stableStringify } from '../lib/hash.ts';
import type { IntegrationInput, IntegrationResult, IntegrationSpec, LoadedInput } from './spec.ts';

const q = (dir: string, f: string) => join(dir, f).replace(/'/g, "''");

/** Resolve the latest immutable Dataset Version dir of a dataset, and read its manifest (to pin it). */
function latestVersion(dataset: string): { dir: string; manifest: Record<string, unknown> } {
  const base = join(PATHS.datasets, dataset);
  const dirs = readdirSync(base)
    .map((d) => join(base, d))
    .filter((d) => statSync(d).isDirectory())
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (dirs.length === 0) throw new Error(`no Dataset Version under ${base} — run its pipeline first.`);
  const dir = dirs[0]!;
  const manifest = JSON.parse(readFileSync(join(dir, 'dataset-version-manifest.json'), 'utf8'));
  return { dir, manifest };
}

async function sourceRegisterIds(duck: Duck, view: string): Promise<string[]> {
  const rows = await duck.all(`SELECT DISTINCT x AS id FROM (SELECT unnest(source_register_ids) AS x FROM ${view}) ORDER BY id`);
  return rows.map((r) => String(r.id));
}

/** LOAD — pin each input's latest immutable version and open a DuckDB view per role. */
async function loadInputs(spec: IntegrationSpec): Promise<{ duck: Duck; loaded: LoadedInput[] }> {
  const duck = await Duck.open();
  const loaded: LoadedInput[] = [];
  for (const { role, dataset } of spec.inputs) {
    const { dir, manifest } = latestVersion(dataset);
    await duck.run(`CREATE VIEW ${role}_obs  AS SELECT * FROM read_parquet('${q(dir, 'observation.parquet')}')`);
    await duck.run(`CREATE VIEW ${role}_prov AS SELECT * FROM read_parquet('${q(dir, 'provenance.parquet')}')`);
    const source_register_ids = await sourceRegisterIds(duck, `${role}_prov`);
    loaded.push({
      role,
      dataset,
      dataset_version_id: String(manifest.dataset_version_id),
      content_fingerprint: String(manifest.content_fingerprint),
      vintage_retrieved_at: String(manifest.vintage_retrieved_at),
      source_register_ids,
      is_publishable: Boolean(manifest.is_publishable),
      dir,
    });
  }
  return { duck, loaded };
}

/**
 * BUILD — load the pinned inputs and INTEGRATE via the spec. Pure and deterministic: no wall-clock
 * enters the cells or provenance (M5 — the vintage lives on the manifest that mint() writes).
 */
export async function buildIntegration(spec: IntegrationSpec): Promise<IntegrationResult> {
  const { duck, loaded } = await loadInputs(spec);
  const byRole = (role: string): LoadedInput => {
    const m = loaded.find((l) => l.role === role);
    if (!m) throw new Error(`integration spec "${spec.integrationName}" referenced unknown role "${role}".`);
    return m;
  };
  const composed = await spec.compose({ duck, inputs: loaded, byRole, obs: (r) => `${r}_obs`, prov: (r) => `${r}_prov` });
  await duck.close();

  // The pinned inputs, without their on-disk dirs (the dirs are not part of the fingerprint).
  const inputs: IntegrationInput[] = loaded.map(({ dir: _dir, ...rest }) => rest);
  return { cells: composed.cells, provenance: composed.provenance, inputs, integrationNotes: composed.notes, knownGaps: composed.knownGaps };
}

/** GENERATE — a pure content fingerprint of an integration result (no wall-clock). Same inputs → same id. */
export function fingerprintOf(spec: IntegrationSpec, res: IntegrationResult): string {
  const cells = res.cells; // compose emits cells in a deterministic order (the spec's own ordering)
  const provenance = [...res.provenance].sort((a, b) => String(a.provenance_id).localeCompare(String(b.provenance_id)));
  const inputs = [...res.inputs].sort((a, b) => a.dataset.localeCompare(b.dataset));
  return sha256Text(stableStringify({ cells, provenance, inputs, integration_methodology_version: spec.integrationMethodologyVersion }));
}

export type IntegrationMintResult = { integrationId: string; dir: string; cellCount: number; fingerprint: string };

/** VALIDATE + GENERATE + WRITE — freeze the immutable, content-addressed integrated view. */
export async function mintIntegration(spec: IntegrationSpec, res: IntegrationResult): Promise<IntegrationMintResult> {
  const cells = res.cells;
  const provenance = [...res.provenance].sort((a, b) => String(a.provenance_id).localeCompare(String(b.provenance_id)));

  const fingerprint = fingerprintOf(spec, res);
  const integrationId = 'ix1-' + fingerprint.slice(0, 12);
  const dir = join(PATHS.repoRoot, 'data/integrations', spec.integrationName, integrationId);
  mkdirSync(dir, { recursive: true });

  // ── VALIDATE — the shared canonical gates, before writing ────────────────────────
  const provIds = new Set(provenance.map((p) => String(p.provenance_id)));
  for (const c of cells) {
    // 1:1 provenance (every cell resolves to a provenance row)
    if (!provIds.has(String(c.provenance_id))) throw new Error(`VP FAILED: cell ${String(c.reference_month ?? '?')} has no provenance row.`);
    // combined class never stronger than the weakest present input (M3), via the spec's class accessor
    const { present, combined } = spec.cellClasses(c);
    if (present.length) {
      const weakestIdx = Math.max(...present.map((x) => UNCERTAINTY_CLASSES.indexOf(x)));
      const combinedIdx = UNCERTAINTY_CLASSES.indexOf(combined as UncertaintyClass);
      if (combinedIdx < weakestIdx)
        throw new Error(`VP FAILED (M3): a cell's combined class '${String(combined)}' is STRONGER than its weakest input.`);
    }
  }
  spec.vpExtra?.(cells, provenance);

  // ── WRITE — cells + provenance Parquet (schemas supplied by the spec) ─────────────
  const duck = await Duck.open();
  await duck.createTable('cells', spec.cellColumns, cells);
  await duck.createTable('prov', spec.provenanceColumns, provenance);
  await duck.copyToParquet('cells', join(dir, 'integrated_view.parquet'));
  await duck.copyToParquet('prov', join(dir, 'integration_provenance.parquet'));

  // ── VALIDATE — reproducibility round-trip (INV-7), owned by the spec ──────────────
  await spec.verifyRoundTrip(duck, join(dir, 'integrated_view.parquet'), cells);
  await duck.close();

  // ── WRITE — the manifest (the vintage clock + pinned inputs + narrative + gaps) ───
  const manifest = {
    integration_name: spec.integrationName,
    integration_version_id: integrationId,
    content_fingerprint: fingerprint,
    build_timestamp: new Date().toISOString(), // M5 clock 2 — varies; NOT in the fingerprint
    integration_methodology_version: spec.integrationMethodologyVersion,
    canon_version: CANON_VERSION,
    data_model_version: DATA_MODEL_VERSION,
    stack_version: STACK_VERSION,
    inputs: res.inputs, // the pinned immutable Dataset Versions (id + fingerprint + vintage)
    join_strategy: spec.manifest.join_strategy,
    uncertainty_rule: spec.manifest.uncertainty_rule,
    spatial_frame: spec.manifest.spatial_frame,
    cell_count: cells.length,
    is_publishable: false,
    publication_block_reason: spec.manifest.publication_block_reason,
    integration_notes: res.integrationNotes,
    known_gaps: res.knownGaps,
  };
  writeFileSync(join(dir, 'integration-manifest.json'), JSON.stringify(manifest, null, 2));
  spec.writeDataDictionary(dir, integrationId, cells);

  console.log(`[integration] VP passed. minted immutable integration ${spec.integrationName}/${integrationId} (${cells.length} cells) → ${dir}`);
  return { integrationId, dir, cellCount: cells.length, fingerprint };
}

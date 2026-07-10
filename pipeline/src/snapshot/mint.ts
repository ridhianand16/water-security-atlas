/**
 * snapshot/mint.ts — freeze the District Snapshots into immutable, content-addressed reader artifacts.
 *
 * Mirrors Stage 3 (mint) and the integration mint, one layer up. The snapshot SET id is a pure function
 * of the drafts' content + the pinned input versions + the builder methodology version — no wall-clock —
 * so a re-run mints the SAME set id (INV-7). Each district snapshot also carries its own deterministic,
 * content-addressed id. The build vintage (M5 clock-2) is stamped here, onto the artifact and its manifest,
 * and is deliberately NOT part of any fingerprint. "Change mints, never mutates" (M4): a re-run against
 * newer Dataset Versions mints a NEW set and preserves the old.
 *
 * Output tree (a NEW reader-artifact category, alongside data/datasets and data/integrations):
 *   data/snapshots/district-availability/<setId>/
 *     <place_id>.json            — the canonical District Snapshot (the contract), one per district
 *     snapshot-set-manifest.json — pinned inputs, builder version, vintage, publication block, district list
 *     data-dictionary.md         — the explanation of the snapshot structure
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CANON_VERSION, DATA_MODEL_VERSION, PATHS, STACK_VERSION } from '../lib/canon.ts';
import { sha256Text, stableStringify } from '../lib/hash.ts';
import { BUILDER_METHODOLOGY_VERSION, SNAPSHOT_SCHEMA, SNAPSHOT_SET_NAME, type SnapshotBuildResult } from './build.ts';
import type { DistrictSnapshot, DistrictSnapshotDraft, PinnedInput } from './types.ts';

/**
 * The CONTENT-IDENTITY projection used for hashing. Inputs are pinned by their immutable content
 * identity (version_id + content_fingerprint); their `vintage_retrieved_at` is a wall-clock (M5
 * clock-2) that can vary across re-acquisitions of identical-content data, so — exactly as a Dataset
 * Version excludes its own vintage from its id — it is carried in the payload but excluded from the
 * fingerprint. A snapshot's id is thus a pure function of the immutable CONTENT of its inputs + the
 * projected facts, stable across input re-mints and re-acquisitions.
 */
function withoutVolatileClocks(inputs: PinnedInput[]): Omit<PinnedInput, 'vintage_retrieved_at'>[] {
  return inputs.map(({ vintage_retrieved_at: _v, ...rest }) => rest);
}
function contentOf(draft: DistrictSnapshotDraft): unknown {
  return { ...draft, inputs: withoutVolatileClocks(draft.inputs) };
}

/** Deterministic per-district id: a pure hash of the draft's content identity (no wall-clock, no id). */
function snapshotId(draft: DistrictSnapshotDraft): string {
  return 'snap_' + sha256Text(stableStringify(contentOf(draft))).slice(0, 16);
}

/** Pure content fingerprint of the whole snapshot set (no wall-clock). Same input CONTENT → same set id. */
export function fingerprintSet(res: SnapshotBuildResult): string {
  const drafts = [...res.drafts].sort((a, b) => a.district.place_id.localeCompare(b.district.place_id)).map(contentOf);
  const inputs = withoutVolatileClocks([...res.inputs].sort((a, b) => a.version_id.localeCompare(b.version_id)));
  return sha256Text(stableStringify({ drafts, inputs, builder_methodology_version: BUILDER_METHODOLOGY_VERSION }));
}

export type SnapshotMintResult = { setId: string; dir: string; districtCount: number; fingerprint: string; files: string[] };

export async function mintSnapshots(res: SnapshotBuildResult): Promise<SnapshotMintResult> {
  const drafts = [...res.drafts].sort((a, b) => a.district.place_id.localeCompare(b.district.place_id));
  if (drafts.length === 0) throw new Error('VP FAILED: no district snapshots to mint.');

  const fingerprint = fingerprintSet(res);
  const setId = 'snap1-' + fingerprint.slice(0, 12);
  const dir = join(PATHS.repoRoot, 'data/snapshots', SNAPSHOT_SET_NAME, setId);
  mkdirSync(dir, { recursive: true });

  const generatedAt = new Date().toISOString(); // M5 clock-2 — varies; NOT in any fingerprint
  const files: string[] = [];

  for (const draft of drafts) {
    // ── Semantic gates BEFORE writing (the snapshot's VP) ────────────────────────────
    // VP-S4 — publication floor inherited (INV-8): every input blocked ⇒ snapshot not publishable.
    if (res.inputs.some((i) => !i.is_publishable) && draft.publication.is_publishable !== false)
      throw new Error(`VP-S4 FAILED: ${draft.district.place_id} claims publishable while an input is blocked (INV-8).`);
    // VP-S5 — no silent spatial lie (INV-6): a district indicator's dataset is never the reservoir set;
    // reservoir/point Places live ONLY in regional_context.
    for (const ind of draft.indicators)
      if (ind.dataset === 'reservoir-storage')
        throw new Error(`VP-S5 FAILED: ${draft.district.place_id} attributes reservoir storage to a district (INV-6). It must stay regional_context.`);
    if (draft.regional_context.attributed_to_district !== false)
      throw new Error(`VP-S5 FAILED: ${draft.district.place_id} regional_context is flagged as district-attributed (INV-6).`);
    // VP-S7 — two clocks present (M5): every observation carries a reference period (clock 1).
    for (const ind of draft.indicators)
      for (const s of ind.series)
        for (const o of s.observations)
          if (!o.reference_period.start || !o.reference_period.end)
            throw new Error(`VP-S7 FAILED: observation ${o.observation_id} is missing its reference period (M5).`);

    // Identity first for a human reader; key order is cosmetic (the fingerprint sorts keys, so it is unaffected).
    const { snapshot_schema, ...rest } = draft;
    const snapshot: DistrictSnapshot = {
      snapshot_schema,
      snapshot_id: snapshotId(draft),
      generated_at: generatedAt,
      ...rest,
    } as DistrictSnapshot;
    const file = `${draft.district.place_id}.json`;
    writeFileSync(join(dir, file), JSON.stringify(snapshot, null, 2) + '\n');
    files.push(file);

    // ── Reproducibility round-trip (INV-7 at the artifact level): the written JSON re-fingerprints
    //    to the same content-addressed id it was built from (id + vintage excluded, as designed). ──
    const readBack = JSON.parse(readFileSync(join(dir, file), 'utf8')) as DistrictSnapshot;
    const { snapshot_id: _id, generated_at: _ts, ...roundtripDraft } = readBack;
    if (snapshotId(roundtripDraft as DistrictSnapshotDraft) !== snapshot.snapshot_id)
      throw new Error(`VP FAILED (INV-7): ${file} did not round-trip through JSON deterministically.`);
  }

  // ── Snapshot-set manifest (the vintage clock + pinned inputs + what the set contains) ──
  const manifest = {
    snapshot_set: SNAPSHOT_SET_NAME,
    snapshot_set_id: setId,
    snapshot_schema: SNAPSHOT_SCHEMA,
    content_fingerprint: fingerprint,
    build_timestamp: generatedAt, // M5 clock-2 — varies; not in the fingerprint
    builder_methodology_version: BUILDER_METHODOLOGY_VERSION,
    canon_version: CANON_VERSION,
    data_model_version: DATA_MODEL_VERSION,
    stack_version: STACK_VERSION,
    inputs: res.inputs, // the pinned immutable Dataset/integration versions this set is a pure function of
    districts: drafts.map((d) => ({ place_id: d.district.place_id, name: d.district.name, file: `${d.district.place_id}.json` })),
    is_publishable: false,
    publication_block_reason:
      'Inherited from the input Dataset Versions (INV-8): DR-0003 unsigned; per-resource GODL labels unconfirmed. These snapshots build & reconcile only — they do not publish.',
    schema_status:
      'PROVISIONAL — produced ahead of the Design Brief (Phase 4). The reader-facing field shape is subject to that Brief; the facts and their provenance are not.',
  };
  writeFileSync(join(dir, 'snapshot-set-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  writeDataDictionary(dir, setId, drafts);

  console.log(`[snapshot] VP passed. minted immutable snapshot set ${SNAPSHOT_SET_NAME}/${setId} (${drafts.length} districts) → ${dir}`);
  return { setId, dir, districtCount: drafts.length, fingerprint, files };
}

function writeDataDictionary(dir: string, setId: string, drafts: DistrictSnapshotDraft[]): void {
  const names = drafts.map((d) => d.district.name).join(', ');
  const md = `# Data dictionary — ${SNAPSHOT_SET_NAME} / ${setId}

**Immutable District Snapshot set.** ${drafts.length} districts (${names}), water year 2010.
A **District Snapshot** is the canonical, reader-facing projection of everything the observatory knows
about ONE district at a specific set of immutable Dataset Versions — the contract between the backend and
every consumer (frontend, API, search, maps, exports). It composes Observations already minted by the
ingestion pipelines; it coins no new Indicator and mints no new atomic Observation.
**PROVISIONAL — not for publication** (both source Dataset Versions are INV-8 blocked; schema pre-Design-Brief).

## Files
| File | Content |
|---|---|
| \`<place_id>.json\` | one canonical District Snapshot (the contract) |
| \`snapshot-set-manifest.json\` | pinned inputs (id + fingerprint + vintage), builder version, publication block |
| \`data-dictionary.md\` | this file |

## The snapshot structure (top-level keys of \`<place_id>.json\`)
- **snapshot_schema / snapshot_id / generated_at / *_version** — the snapshot's own identity and the canon/model/stack it was built against. \`snapshot_id\` is content-addressed (a pure hash of the content); \`generated_at\` is the build vintage (M5 clock-2) and is the ONLY non-deterministic field.
- **publication** — \`is_publishable: false\` and why (INV-8, inherited from inputs).
- **district** — District metadata: canonical \`place_id\`, level, name, state, admin system, boundary vintage, geometry status, the provisional-identity caveat, the harm-floor note.
- **question / answers_scope** — the Charter anchor scoped to this district, and an honest statement of which slice this snapshot answers.
- **dimension_coverage** — all five Charter water-security dimensions, each with status \`district-resolved | regional-only | absent\` and a plain-language "how we would know". Absence is stated, not hidden (Charter DP9 / N4).
- **indicators[]** — the district-resolved Indicators (here \`rainfall-depth\`). Each carries its global definition, the realizing Dataset Version, the declared M7 \`crosswalk\`, and \`series[]\` (one per grain). Each **series** carries its uncertainty class + basis, a single \`provenance\` block (the surfaced Citation the series shares), a coverage summary, and \`observations[]\`.
- **observations[]** — the atoms: \`observation_id\`, \`reference_period\` (clock 1), \`value\` + \`unit\`, \`uncertainty_class\` (on the fact, non-strippable — D4/M3), \`method\` (the per-fact derivation, e.g. which days were summed), \`coverage\` (monthly), and \`provenance_id\` (resolves in-doc to \`series.provenance\`; and to the Dataset Version's parquet for the full lineage). The series-level \`provenance\` block carries only what every observation shares: the Citation, the Source register ids, the methodology version, the M7 crosswalk id, the raw-snapshot roots, and the Dataset Version.
- **regional_context** — reservoir storage + the rainfall×reservoir integration at the STATE scale, explicitly \`attributed_to_district: false\`. Names exactly why it cannot be localized (the deferred reservoir→district crosswalk, DR-0003 / INV-6). References the immutable integration by id + fingerprint (no duplication of its analysis).
- **inputs[]** — the pinned immutable Dataset/integration versions this snapshot is a pure function of.
- **sources[] / methodology_references[]** — deduped Source references (terminating at IMD/CWC, never the data.gov.in route) and the Methodologies the figures were derived under.
- **provenance_note / known_gaps** — how to trace any figure home in one action, and the merged district-relevant gaps.

## Traceability (every value → its source, in one action)
\`observation.provenance_id\` → \`series.provenance.citation_text\` (names IMD/CWC at vintage) → \`observation_id\` + \`dataset_version_id\` resolve inside that Dataset Version's \`observation.parquet\` / \`provenance.parquet\` to the byte-exact raw snapshot. Provenance is carried forward, never stripped (M3/D4); it terminates at the primary agency, never at the access route.

## Reproducibility
The set is content-addressed: \`snapshot_set_id = snap1-<sha[:12]>\` of \`{district drafts, pinned inputs, builder version}\`. A re-run on the same inputs mints the same id (INV-7). \`generated_at\` / \`build_timestamp\` carry the vintage and are excluded from the fingerprint (M5).
`;
  writeFileSync(join(dir, 'data-dictionary.md'), md);
}

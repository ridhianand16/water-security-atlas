# Data dictionary — district-availability / snap1-094619ca795e

**Immutable District Snapshot set.** 3 districts (Nagpur, Nashik, Pune), water year 2010.
A **District Snapshot** is the canonical, reader-facing projection of everything the observatory knows
about ONE district at a specific set of immutable Dataset Versions — the contract between the backend and
every consumer (frontend, API, search, maps, exports). It composes Observations already minted by the
ingestion pipelines; it coins no new Indicator and mints no new atomic Observation.
**PROVISIONAL — not for publication** (both source Dataset Versions are INV-8 blocked; schema pre-Design-Brief).

## Files
| File | Content |
|---|---|
| `<place_id>.json` | one canonical District Snapshot (the contract) |
| `snapshot-set-manifest.json` | pinned inputs (id + fingerprint + vintage), builder version, publication block |
| `data-dictionary.md` | this file |

## The snapshot structure (top-level keys of `<place_id>.json`)
- **snapshot_schema / snapshot_id / generated_at / *_version** — the snapshot's own identity and the canon/model/stack it was built against. `snapshot_id` is content-addressed (a pure hash of the content); `generated_at` is the build vintage (M5 clock-2) and is the ONLY non-deterministic field.
- **publication** — `is_publishable: false` and why (INV-8, inherited from inputs).
- **district** — District metadata: canonical `place_id`, level, name, state, admin system, boundary vintage, geometry status, the provisional-identity caveat, the harm-floor note.
- **question / answers_scope** — the Charter anchor scoped to this district, and an honest statement of which slice this snapshot answers.
- **dimension_coverage** — all five Charter water-security dimensions, each with status `district-resolved | regional-only | absent` and a plain-language "how we would know". Absence is stated, not hidden (Charter DP9 / N4).
- **indicators[]** — the district-resolved Indicators (here `rainfall-depth`). Each carries its global definition, the realizing Dataset Version, the declared M7 `crosswalk`, and `series[]` (one per grain). Each **series** carries its uncertainty class + basis, a single `provenance` block (the surfaced Citation the series shares), a coverage summary, and `observations[]`.
- **observations[]** — the atoms: `observation_id`, `reference_period` (clock 1), `value` + `unit`, `uncertainty_class` (on the fact, non-strippable — D4/M3), `method` (the per-fact derivation, e.g. which days were summed), `coverage` (monthly), and `provenance_id` (resolves in-doc to `series.provenance`; and to the Dataset Version's parquet for the full lineage). The series-level `provenance` block carries only what every observation shares: the Citation, the Source register ids, the methodology version, the M7 crosswalk id, the raw-snapshot roots, and the Dataset Version.
- **regional_context** — reservoir storage + the rainfall×reservoir integration at the STATE scale, explicitly `attributed_to_district: false`. Names exactly why it cannot be localized (the deferred reservoir→district crosswalk, DR-0003 / INV-6). References the immutable integration by id + fingerprint (no duplication of its analysis).
- **inputs[]** — the pinned immutable Dataset/integration versions this snapshot is a pure function of.
- **sources[] / methodology_references[]** — deduped Source references (terminating at IMD/CWC, never the data.gov.in route) and the Methodologies the figures were derived under.
- **provenance_note / known_gaps** — how to trace any figure home in one action, and the merged district-relevant gaps.

## Traceability (every value → its source, in one action)
`observation.provenance_id` → `series.provenance.citation_text` (names IMD/CWC at vintage) → `observation_id` + `dataset_version_id` resolve inside that Dataset Version's `observation.parquet` / `provenance.parquet` to the byte-exact raw snapshot. Provenance is carried forward, never stripped (M3/D4); it terminates at the primary agency, never at the access route.

## Reproducibility
The set is content-addressed: `snapshot_set_id = snap1-<sha[:12]>` of `{district drafts, pinned inputs, builder version}`. A re-run on the same inputs mints the same id (INV-7). `generated_at` / `build_timestamp` carry the vintage and are excluded from the fingerprint (M5).

# Water Security Atlas — District Snapshot Strategy & Report (B04)

**Artifact:** `docs/snapshot-strategy.md`
**Position in the lifecycle:** **Phase 5 (Build)**, first reader-facing data artifact — the **Stage-4 reader projection** of `docs/build-pipeline.md` (A8, "per-district JSON"). B01 built the first canonical ingestion pipeline (IMD rainfall); B02 proved the engine on a structurally inverse dataset (CWC reservoirs); B03 integrated the two into one honest analytical view. **B04 asks: can the observatory produce the canonical reader-facing artifact — everything it knows about one district, at a specific set of Dataset Versions — as the single contract between the backend and every future consumer, without laundering, duplication, or a silent spatial lie?**
**Drafted by:** Lead Product Engineer session (B04), for the Product Director.
**Canon:** Written against the studio canon in `../public-data-lab/studio/` (2026-07-04) and this repo's `docs/methodology.md`, `docs/build-pipeline.md`, `docs/integration-strategy.md`, `decisions/0003`, `decisions/0004`. Precedence: **canon → Mandate → Charter → Methodology → build-pipeline.md → this document.**

> **Status.** **Built, runs on real data, not for publication.** `npm run snapshot` projects the two immutable Dataset Versions and the immutable integration into immutable, content-addressed **District Snapshots** and demonstrates the finding + full traceability. Publication is blocked (INV-8), inherited from the inputs. The **schema is PROVISIONAL** — produced ahead of the Design Brief (Phase 4), which will constrain the reader-facing field shape; the facts and their provenance are not provisional.
> **The one rule that governed every choice:** project **only** what the observatory genuinely knows about *this* district, and refuse every attribution it cannot honestly make. The smallest honest snapshot beats the richest dishonest one.

---

## 1. What a District Snapshot is (and why it is the contract)

A **District Snapshot** is the canonical, reader-facing representation of everything the observatory knows about **one district at a specific set of Dataset Versions**. It is the Stage-4 reader artifact the build pipeline already anticipated (`build-pipeline.md` A8: "per-district JSON … embeds `value + unit + uncertainty_class + verification_status + reference_period + vintage + Citation`"). It is the **single contract** between the Data Engineer's raw→dataset pipeline (Stages 0–3) and **every** downstream consumer — frontend, APIs, search, maps, exports, future AI — so that **no consumer ever needs to read raw datasets or DuckDB internals**.

It introduces **no new canonical Studio entity**. Like the B03 integration, it *composes* Observations already minted by the ingestion pipelines and *projects* them, per Place, into a legible payload. It coins no new global Indicator (DM4) and mints no new atomic Observation — it is a **projection**, not a new source of truth.

One district snapshot is one JSON document (`data/snapshots/district-availability/<setId>/<place_id>.json`). The full set is content-addressed and immutable, exactly like a Dataset Version.

## 2. The one honesty constraint that shaped everything: reservoirs are not district facts

The observatory holds two Availability datasets, but they resolve to **different kinds of Place**:

| | Rainfall (`district-rainfall`) | Reservoir storage (`reservoir-storage`) |
|---|---|---|
| Place | **districts** (`admin-2`) — Pune, Nashik, Nagpur | **points** (reservoirs) — no coordinate, **no district** |
| Class | estimated (upstream M7 areal average) | measured (gauge, no reallocation) |
| District-resolvable? | **Yes** — genuine district facts | **No** — the reservoir→district crosswalk is deferred (DR-0003) |

So a *District* Snapshot for Pune can honestly contain the district's **rainfall** (district-resolved), but it **cannot** contain reservoir storage attributed to Pune district — assigning a point reservoir to a district is itself a value-reallocating crosswalk on undeclared geometry (measured → estimated, M7) — a **silent spatial lie** (INV-6, Principle 8) that DR-0003 and DR-0004 already refused.

The snapshot resolves this the studio's way — by **layering, not laundering**:

- **`indicators[]`** carries only what is genuinely district-resolved (rainfall).
- **`regional_context`** carries the reservoir + integration picture at the **state scale**, flagged `attributed_to_district: false`, and states *exactly why* it cannot be localized. It **references** the immutable integration by id + fingerprint (no copy of its analysis).
- **`dimension_coverage`** lists all five Charter dimensions and marks the four with no dataset **`absent`** — an honest "not yet known," not a hidden gap (Charter Decision Principle 9 / N4).

This is the Charter's *"and how would we know"* made into a data structure: the snapshot is as clear about what it does **not** know as about what it does.

## 3. The generation pipeline (how it is built)

The snapshot layer sits **on top of** the ingestion + integration layers and reuses their primitives (`Duck`, `hash`, `canon`) unchanged. It touches neither dataset spec, nor Stages 0–3, nor the integration build.

```
 district-rainfall/v1-f64b25f21278   reservoir-storage/v1-c67135dcdeaf   rainfall-x-reservoir/ix1-3bcaf6179a93
 (IMD, estimated, districts)          (CWC, measured, points)             (state-scale integration)
        │  pinned by id + content fingerprint (a pure function of immutable inputs)
        ▼   snapshot/build.ts  — project per Place; refuse every attribution it cannot make
     district-resolved indicators (rainfall) · regional_context (reservoir/integration, NOT attributed)
     dimension_coverage (all five Charter dims, absence stated) · sources · methodology refs · gaps
        │   VP-S1..S3 (build): shared-lineage homogeneity · frozen-taxonomy class · resolvable Source+Citation
        ▼   determinism gate — rebuild independently, compare fingerprints (INV-7)
        ▼   snapshot/mint.ts  — content-address the set (snap1-<sha[:12]>); write one JSON per district
     VP-S4..S7 (mint): publication floor (INV-8) · no silent spatial lie (INV-6) · JSON round-trip · two clocks (M5)
        │
        ▼   snapshot/demo.ts  — read a snapshot as a CONSUMER, then trace one figure home to the Dataset Version
     data/snapshots/district-availability/<setId>/
       in-mh-pune.json · in-mh-nashik.json · in-mh-nagpur.json
       snapshot-set-manifest.json (pinned inputs, builder version, publication block) · data-dictionary.md
```

- **Reproducible by hash (INV-7).** The set id is a pure function of `{district drafts, pinned inputs, builder methodology version}` — no wall-clock. A re-run mints the **same** id (`snap1-094619ca795e`); the build proves it with a second independent build before minting.
- **Change mints, never mutates (M4).** A run against newer Dataset Versions mints a **new** snapshot set; the old persists.
- **Two clocks (M5).** Each observation carries its reference period (clock 1); the vintage (clock 2) lives on the pinned inputs and the set manifest, never in the fingerprint.

## 4. The demonstration (`npm run snapshot`) — real data, one district, traced home

A complete snapshot for **Pune** (real IMD data, water year 2010), abridged from `in-mh-pune.json`:

```
District Snapshot — Pune (in-mh-pune), Maharashtra   ·  publishable: false (INV-8)
  dimension coverage:  availability = district-resolved ·  access/quality/reliability/resilience = absent
  Indicator: Rainfall depth (mm), estimated (measured → estimated, M7)
    month     mm      coverage   complete
    2010-08  218.3     27/31        ·
    2010-09  192.6     30/30        ✓
    2010-11  186.5     30/30        ✓
    …   coverage summary: 10 months, 3 complete, mean coverage 0.51   (Feb–Mar 2011 are gaps, not zeros — N4)
  Regional context (state scale — NOT attributed to this district):
    monsoon window (Jun–Dec) ~1001 mm → storage +1.603 BCM; dry window (Jan–May) ~2 mm → −1.279 BCM;
    storage peaked 2010-11, rainfall 2010-09 — a lag invisible in either dataset alone (integration ix1-3bcaf6179a93).
```

**The one-action trace, demonstrated end to end** (`snapshot/demo.ts` reads the JSON as a consumer, then walks one figure home):

```
value in snapshot: 218.328204 mm  ·  class: estimated  ·  provenance_id: prov_b90d6afffbf6580d  ·  dataset_version: v1-f64b25f21278
  → resolved in Dataset Version: value=218.328204 mm, class=estimated
    Source (terminus): WSA-S-04, WSA-S-05 — India Meteorological Department (IMD)   ·   raw snapshot: 5212d5991a79…
  ✓ the snapshot figure matches its Dataset Version atom exactly (provenance intact).
```

Every value in the snapshot resolves in one action: an observation's `provenance_id` + `series.provenance.citation_text` names the primary agency (IMD/CWC) at its vintage; its `observation_id` + `dataset_version_id` resolve inside that Dataset Version's `observation.parquet` / `provenance.parquet` back to the byte-exact raw snapshot. **Provenance terminates at the primary agency, never at the data.gov.in access route.**

## 5. The report the brief requires

### 5.1 What was reused **unchanged**

- **The engine primitives** — `lib/duck.ts` (typed Parquet I/O), `lib/hash.ts` (`sha256Text` / `stableStringify` content-addressing, reused verbatim one layer up), `lib/canon.ts` (frozen `UNCERTAINTY_CLASSES` order, version stamps, `PATHS`). Not one line changed.
- **The three immutable inputs** — `district-rainfall/v1-f64b25f21278`, `reservoir-storage/v1-c67135dcdeaf`, and the integration `ix1-3bcaf6179a93` — consumed as-is, pinned by id + fingerprint. The snapshot is a **reader** of them, exactly as the integration is a reader of the two Dataset Versions.
- **The B01/B02/B03 disciplines** — content-addressed immutability (M4), the two-clock rule (M5), the determinism self-test (INV-7), publication-floor inheritance (INV-8), and the "resolve home to the primary Source" provenance walk — reused verbatim, one layer up.
- **Zero regression, proven:** `verify:rainfall` still mints `v1-f64b25f21278`, `verify:reservoir` still mints `v1-c67135dcdeaf`, and `npm run integrate` still mints `ix1-3bcaf6179a93`. The snapshot layer is **purely additive**.

### 5.2 What new components were introduced

A new, additive `pipeline/src/snapshot/` module (mirroring `integration/`), plus a new `data/snapshots/` reader-artifact tree:

- **`types.ts`** — the `DistrictSnapshot` contract shape (schema `wsa-district-snapshot/v1`): district metadata, dimension coverage, indicators → series → observations (each carrying class + method + coverage + provenance), regional context, pinned inputs, sources, methodology references, gaps.
- **`build.ts`** — the projection: reads the pinned versions, builds one snapshot per district, and runs the build-time gates (VP-S1 shared-lineage homogeneity, VP-S2 frozen-taxonomy class, VP-S3 resolvable Source + Citation).
- **`mint.ts`** — content-addresses the set, writes one JSON per district + a set manifest + a data dictionary, and runs the mint-time gates (VP-S4 publication floor, VP-S5 no silent spatial lie, VP-S7 two clocks) and a JSON round-trip (INV-7).
- **`run.ts` / `demo.ts`** — orchestration (build → determinism gate → mint → demonstrate) and the consumer-plus-traceability demonstration.
- **Two `package.json` scripts** — `snapshot`, `snapshot:query`. The only edit to anything pre-existing (besides `.gitignore`, which lists `data/snapshots/` alongside the other regenerable data trees per T2/§9).

### 5.3 Why the snapshot **format** was chosen (JSON, per-district, content-addressed)

- **JSON, not Parquet.** Dataset Versions are Parquet (the analytical, columnar substrate). A *reader* artifact is different: it is embedded into prerendered pages and consumed by APIs/search/exports. `technology.md` §2 and `build-pipeline.md` A8 both name **static JSON** as the reader-facing durable form. JSON is self-describing, diff-able, human-readable (the brief's "human-readable where practical"), and needs no engine to read — which is the whole point of a contract "no consumer needs DuckDB for."
- **Per-district, not one big file.** The reader's unit of identification is the district (Charter §4); a district page prerenders from exactly one file. One document per Place keeps the contract addressable and cache-friendly (`build-pipeline.md` A8, content-hashed).
- **Content-addressed + immutable.** The same M4/INV-7 discipline as every other artifact: a snapshot set is `snap1-<sha[:12]>` of its inputs + content; a re-run is idempotent; an update mints a new set and preserves the old.
- **Provenance factored, never stripped.** Each observation carries its class (non-strippable, D4) + its per-fact `method` + a `provenance_id`; the shared Citation/Source/methodology lineage is factored once to the series and referenced by id — one-action traceable **without** repeating a 400-character citation on 160 rows. Duplication is avoided by *reference*, not by *stripping* (D4 preserved).

### 5.4 Is it suitable as the **long-term contract** between the backend and all client applications? — **verdict**

**Yes — with one honest boundary.** The format satisfies every property a durable contract needs:

- **Complete & self-describing** — a consumer gets district identity, every district-resolved figure with its unit/class/coverage/period, the regional context, the pinned source versions, the sources, the methodologies, and the gaps, in one document, with no back-references to raw data required.
- **Traceable** — every value resolves to its Source in one action (demonstrated §4); provenance and class travel with the fact (D4/M3).
- **Honest** — absence is first-class (`dimension_coverage`), the reservoir non-attribution is explicit (INV-6), publication status is carried (INV-8), and nothing is laundered.
- **Durable & portable** — open JSON, content-addressed, backed by immutable Dataset Versions; it survives the platform (T2) and regenerates deterministically from a command (T5).
- **Versioned** — schema, canon, data-model, and stack versions are stamped; an update mints, never mutates (M4).

**The one boundary:** the schema is **PROVISIONAL** until the **Design Brief** (Phase 4) exists. `build-pipeline.md` is explicit that Stage-4 output shape is constrained by the Design Brief; until then the *field layout* may change (the *facts and provenance* will not). So the snapshot is suitable as the long-term contract **in structure and discipline today, and ratifiable as the frozen contract once the Design Brief constrains its reader-facing fields.** Freezing the schema now would be freezing a two-way door before the evidence that shapes it (Operating Principle 2).

### 5.5 Architectural improvements discovered

1. **The per-fact `method` belongs on the Observation, not the series.** VP-S1 caught that the rainfall provenance `method` legitimately varies per figure ("…over 27/31 observed days") while the *source lineage* (Citation, register ids, methodology version, crosswalk, raw roots) is genuinely shared. The honest projection carries `method` per observation and factors only the shared lineage to the series — a small clarification worth carrying into the eventual reader-payload grammar.
2. **A reader-payload grammar is the next Compound candidate.** The `wsa-district-snapshot/v1` schema is the third domain-neutral pattern this observatory has produced (after the ingestion engine and the cross-dataset composition pattern). Whether a **studio-wide reader-payload grammar** (so every observatory's snapshots read alike — Principle 8) should be promoted to `../public-data-lab/playbooks/` is a Compound-step question for the Director. Per the same "wait for the second sample" discipline the ingestion engine and DR-0004 used, this is **flagged as a recommendation, not promoted here.**

## 6. Honest gaps (surfaced, per N4)

1. **Availability only.** Access, quality, reliability, and resilience-governance are `absent` — no dataset ingested yet. Stated, not hidden (Charter DP9).
2. **Reservoir storage is regional, never district.** The reservoir→district crosswalk is deferred (DR-0003); reservoir figures live only in `regional_context` at the state scale.
3. **Provisional place identity.** Districts are keyed by IMD name strings, not LGD/Census codes; geometry is deferred (the spine is undeclared). `place_id`s are provisional.
4. **Coverage is sparse.** Real IMD gaps mean some months are missing entirely (Feb–Mar 2011 for Pune) and most are coverage-flagged accumulations; shown as gaps, never imputed.
5. **Publication blocked (INV-8).** Inherited from both Dataset Versions (DR-0003 unsigned; GODL labels unconfirmed). Build & reconcile only.
6. **Schema provisional (pre-Design-Brief).** The reader-facing field shape awaits Phase 4.

## 7. Reproduce

```bash
# prerequisites — the two Dataset Versions and the integration (regenerate from real data if needed)
npm run pipeline:rainfall        # → district-rainfall/v1-f64b25f21278
npm run pipeline:reservoir       # → reservoir-storage/v1-c67135dcdeaf
npm run integrate                # → rainfall-x-reservoir-availability/ix1-3bcaf6179a93

npm run snapshot                 # build → determinism gate → mint → demonstrate (snap1-094619ca795e)
npm run snapshot:query           # re-run just the consumer + one-action-trace demonstration
npm run typecheck                # clean
npm run verify:rainfall          # zero regression — still v1-f64b25f21278
npm run verify:reservoir         # zero regression — still v1-c67135dcdeaf
```

## 8. Where each canon rule is enforced (audit map)

| Canon rule | Enforced at |
|---|---|
| **M1** Observation is the atom | inputs are Observations; the snapshot projects, never sub-divides |
| **M3 / D4** provenance & class carried forward, non-strippable | each observation carries class + provenance_id; series carries the shared Citation; VP-S2/VP-S3 |
| **M4 / P9** change mints, never mutates | `mint.ts` content-addressed immutable snapshot set |
| **M5** two clocks | reference period on every observation; vintage on inputs/manifest; VP-S7 |
| **M6 / INV-6** no silent spatial lie | reservoirs never attributed to a district; regional_context flagged `attributed_to_district:false`; VP-S5 |
| **M7** reallocation degrades class | rainfall carried as `estimated` with the declared crosswalk note; class read straight from the DV, never strengthened |
| **DM4** no new global Indicator at the edge | regional aggregates stay derived context, referencing the integration; the snapshot coins nothing |
| **N4 / Charter DP9** a gap is a gap | absent dimensions stated; sparse coverage surfaced; nothing imputed |
| **T1 / T2** static-first, durable ≠ operational | static JSON reader artifact; regenerates from the pipeline; not committed to Git |
| **T5 / INV-7** deterministic, re-runnable | `run.ts` determinism gate; `mint.ts` JSON round-trip; same `snap1-…` id across runs |
| **T8** every choice dated & versioned | snapshot stamps schema/builder/canon/data-model/stack versions + pinned inputs |
| **INV-8** license/publication gate | snapshot `is_publishable:false`, inherited from inputs; VP-S4 |

---

*End of B04. The observatory now produces its first reader-facing data artifact — the canonical District Snapshot, the single contract between the backend and every future consumer — with provenance intact, uncertainty honest, absence stated, versions pinned, and full reproducibility. Nothing is published; the schema is ratifiable once the Design Brief (Phase 4) constrains its reader-facing fields.*

# Water Security Atlas — Migration Summary: B01 → B02 (Architecture Validation)

**Artifact:** `docs/migration-b01-to-b02.md`
**Position in the lifecycle:** **Phase 5 (Build)**, second ingestion. B01 delivered the first canonical pipeline (IMD rainfall × district). B02 asks a different question of the *same* code: **is the B01 architecture genuinely reusable, or was it a rainfall pipeline wearing a platform's clothes?** This document records how the architecture evolved to answer that, on a second **real** government dataset (CWC reservoir storage).
**Drafted by:** Lead Data Platform Engineer session (B02), for the Product Director.
**Canon:** Written against the studio canon in `../public-data-lab/studio/` (2026-07-04) and this repo's `docs/build-pipeline.md`, `docs/methodology.md`, `decisions/0003`. Precedence: **canon → Mandate → Charter → Methodology → build-pipeline.md → this code.**

> **Guiding principle of this session.** *Every line of code duplicated from B01 is a design failure unless explicitly justified.* B02 is therefore not a second pipeline; it is a refactor that extracts the genuine platform from B01 and proves it by carrying a structurally different dataset on it — while B01 keeps working, byte for byte.

---

## 1. Result in one screen

Two real government datasets now run through **one engine**. The IMD pipeline is unchanged; the CWC pipeline is structurally its inverse.

| | **B01 — IMD rainfall** | **B02 — CWC reservoir storage** |
|---|---|---|
| Source of truth | IMD (WSA-S-04/05) | CWC (WSA-S-10) |
| Access route | data.gov.in GODL (WSA-S-22) | data.gov.in GODL (WSA-S-22) |
| Acquisition topology | **one** resource, paginated by `district × year` | **twelve** monthly resources, filtered by `reservoir name` |
| Place kind | administrative **district** (admin-2) | **point** reservoir |
| Physical quantity | rainfall depth — a **flow** | live storage — a **stock** |
| Spatial op | grid → district **areal average** (a crosswalk) | **none** (read at the point) |
| Uncertainty class | **estimated** (M7 fires) | **measured** (M7 dormant) |
| Reference period | `day`, `month` (interval, accumulated) | `instant` (a stock, not accumulated) |
| Crosswalk artifact | `crosswalk.parquet` present | **absent** — the absence is the finding |
| Dataset Version id | **`v1-f64b25f21278`** (unchanged from B01) | **`v1-c67135dcdeaf`** (new) |
| Observations | 470 (443 daily + 27 monthly), all *estimated* | 1056 daily, all *measured* |
| Determinism (INV-7) | ✓ identical id across re-runs | ✓ identical id across re-runs |

Reproduce:

```bash
npm run verify:rainfall     # asserts IMD still mints v1-f64b25f21278  (B01 regression anchor)
npm run pipeline:reservoir  # acquires real CWC data → mints v1-c67135dcdeaf
npm run verify -- reservoir # asserts reservoir determinism
```

### Success criteria (from the B02 brief) — evidence

| Criterion | Evidence |
|---|---|
| ✓ IMD continues to work | `verify:rainfall` mints `v1-f64b25f21278` — the exact B01 id, after the full refactor |
| ✓ CWC works | `pipeline:reservoir` ingests 1095 real rows → 1056 measured Observations, minted `v1-c67135dcdeaf` |
| ✓ Both share infrastructure | Stages 0–3 (`stages/*`) + all of `lib/*` are one shared engine; each dataset is a `~350-line` spec |
| ✓ No provenance lost | Every Observation → 1:1 Provenance → Source register id → raw snapshot → Citation, both datasets |
| ✓ Dataset Versions minted identically | One `mint()`; one content-addressing algorithm; same fingerprint payload shape |
| ✓ Canonical Data Model unchanged | `Observation`/`Provenance`/`Crosswalk` shapes preserved; two changes below are *faithful* to data-model.md, not extensions of it |

---

## 2. How the architecture evolved

**B01 (before): a monolith fused to rainfall.** One `canon.ts` mixed frozen studio canon (versions, taxonomy, invariants) with IMD config (the resource id, the slice, the indicator). Each stage `import`ed those IMD constants directly and hardcoded IMD field names, the district/year loop, the two rainfall grains, and the single rule *"nothing may remain measured after the crosswalk."* It was a correct rainfall pipeline; nothing in it *knew* it was one of many.

**B02 (after): an engine + dataset specs.** The refactor cut one seam — the **`DatasetSpec`** — down the middle of B01. Everything true for *every* dataset became the engine; everything true only for rainfall moved into a rainfall spec; CWC is a second spec beside it.

```
                       B01 (monolith)                          B02 (engine + specs)
        ┌──────────────────────────────────┐        ┌───────────────────────────────────────┐
        │  canon.ts  (frozen canon +        │        │  lib/  FROZEN CANON + PLATFORM         │
        │             IMD resource + slice  │        │    canon · types · hash · duck ·       │
        │             + indicator + gaps)   │        │    datagovin · env · spec (interface)  │
        │  stages/*  (IMD field names,      │  ───▶  │  stages/*  ENGINE, spec-driven         │
        │             district loop,        │        │    acquire · parse · reconcile · mint  │
        │             daily+monthly,        │        │            ▲ calls spec.derive()       │
        │             "nothing measured")   │        │  datasets/ THE PLUGINS                 │
        │  places.ts (3 districts)          │        │    rainfall/spec.ts   reservoir/spec.ts│
        └──────────────────────────────────┘        └───────────────────────────────────────┘
             one dataset, no seam                     N datasets; a new one = one spec file
```

The engine runs the identical Stage 0→3 for any spec. A spec supplies only the differences: which resource(s) and filters (Stage 0), which fields and structural checks (Stage 1), which derivation and uncertainty class (Stage 2), which indicator/variables/places and dictionary (Stage 3). The `mint()` step — content-addressing, the canonical Parquet schemas, VP3 — is byte-identical for both, which is *why* IMD's id survived the refactor.

---

## 3. The validation questions, answered

The six questions the B02 brief requires.

### 1. Which components were reused **unchanged**?

The parts B01 already got right, dataset-neutrally:

- **`hash.ts`** — content addressing (snapshot sha, Dataset Version fingerprint, Observation id, provenance/crosswalk short-hashes) and `stableStringify`. Not one line changed; it is what makes both ids deterministic.
- **`duck.ts`** — the typed DuckDB wrapper, the SQL-literal encoders, the typed Parquet writer, BigInt/DATE normalization. Both datasets write their Parquet through it untouched.
- **The Stage 0→3 spine** — acquire → parse → reconcile → mint, and the VP1/VP2/VP3 gate *placement*. The sequence and the gates are the same for both; only their contents are spec-supplied.
- **The content-addressing / minting algorithm** — `sha256(stableStringify({observations, provenance, crosswalk, methodology_version}))` → `v1-<12hex>`. Reused verbatim; the reason "Dataset Versions are minted identically" is literally true.
- **The snapshot + manifest mechanics** — canonical NDJSON ordering, sha-addressed `raw/<slug>/<hash>/`, retrieval manifest as provenance root, **API-key redaction** (§13). Generic; both datasets inherit them.
- **The canonical Parquet schemas** — `observation.parquet` and `provenance.parquet` column sets. Identical bytes-of-schema for both datasets.

### 2. Which components required **extension**?

Extended to admit a second dataset, *without* breaking the first:

- **`canon.ts` was split, not grown.** It shrank to frozen canon only; IMD config left for the rainfall spec. The one genuine *addition* is `PERIOD_TYPES` (see below).
- **`types.ts` — two faithful widenings:**
  - `Observation.reference_period_type`: from the rainfall union `'day' | 'month'` to the canon's **global Time-Period set** (`instant | day | week | month | quarter | year | custom`). Reservoir storage is an `instant`; the old union simply had no room for a stock. This aligns with data-model.md's *"period types global"* — it removes a rainfall-shaped narrowing rather than inventing anything.
  - `Provenance.crosswalk_id`: made **nullable**. A measured point reading passes through no value-reallocating crosswalk, so it has none (M7 is dormant, not violated).
  - `RetrievalManifest.as_of_scope`: from `{state, districts, years}` to a free scope object, so each dataset describes its own slice. (The manifest is *not* in the content fingerprint — M5 keeps vintage off the id — so this cannot perturb IMD's id.)
- **Stage 2's M7/INV-3 check was generalized, not duplicated.** B01 asserted *"0 observations remain `measured` after the crosswalk."* B02 states the same invariant generally: *a fact whose provenance points to a value-reallocating crosswalk may not remain `measured`.* This **fires** for rainfall (every fact crossed the crosswalk) and is correctly **dormant** for reservoirs (no crosswalk) — one check, both behaviours, no branching on dataset name.
- **`acquire`/`parse`/`reconcile`/`mint` became spec-parameterized** — same code, now taking a `DatasetSpec` instead of importing IMD constants.

### 3. Which abstractions proved **incorrect**?

B01 assumptions the second dataset falsified:

- **"Every Observation is `estimated` via an upstream crosswalk."** B01's Stage 2 built a *mandatory* crosswalk and asserted nothing stays `measured`. That is a property of rainfall, not of data. Reservoir storage is `measured` at the gauge with **no** crosswalk. *Fix:* crosswalk is now `0..1` per dataset, and the invariant keys on whether a fact *actually crossed* a reallocating crosswalk.
- **"A derived series has a daily grain and a monthly accumulation."** B01's monthly grain is a `SUM` of daily depths — valid only for a **flow**. A reservoir is a **stock**; summing daily storages is physically meaningless. *Fix:* the number and semantics of grains are a spec's business; reservoir emits one instant grain and no accumulation.
- **"`reference_period_type` is `day` or `month`."** Too narrow: it had no `instant` for a point-in-time stock. *Fix:* the canon's global period-type set.
- **"A Place is an administrative unit with a `boundary_vintage`."** B01's `places.ts` hardcoded districts with an `admin_system` and a boundary vintage. A reservoir is a **point Place** with no boundary at all (data-model.md's Place *kinds*). *Fix:* place identity is spec-owned; the point spec carries `level: 'point'` and an explicit `n/a-point-place` vintage.
- **"Acquisition is one resource paginated by filters."** CWC splits the same logical series across **one resource per month**. *Fix:* the spec emits a list of fetch tasks; the engine paginates each. (B01's single-resource case is just a one-task plan.)

None of these were wrong *for rainfall* — they were **premature generalizations of a sample of one**. B02 is the second sample that shows where the real seams are.

### 4. Which assumptions in B01 were **rainfall-specific**?

Cleanly separable, all now inside `datasets/rainfall/spec.ts`: the data.gov.in resource id and the `district × year` filter scheme; the field names (`_state_`, `district`, `avg_rainfall`, …); the district Places and the `imd-gridmodel-district-names` admin system; the grid→district **areal-average crosswalk** and its `measured → estimated` reclass; the daily-dedup + monthly-accumulation SQL; the `mm` unit and the `rainfall-depth` indicator; the water-year windowing; and the citation text. Every one is IMD-shaped and none leaks into the engine any more.

### 5. Which parts should become **shared platform infrastructure**?

Recommended for promotion to the (currently empty) studio playbook `../public-data-lab/playbooks/`, because they proved dataset-neutral across two genuinely different sources:

- the **Stage 0→3 engine** and the VP1/VP2/VP3 gate placement;
- **content-addressing + immutable Dataset-Version minting** (the id is a pure function of data + methodology version);
- the **snapshot/manifest memory duty** and **API-key redaction**;
- the **canonical Observation/Provenance Parquet schemas** and the `Duck` writer;
- the **`DatasetSpec` seam itself** — the shape of "what a new dataset must provide";
- the **shared data.gov.in datastore client** (for any Indian-government observatory on GODL);
- the **general M7/INV-3 rule** (crosswalk-degrades-class), now stated once for all datasets.

This mirrors the recommendation already flagged in `docs/build-pipeline.md` §12 and `docs/methodology.md` §11 — B02 is the evidence that the flag was right. *Flagged for the Director to promote; not promoted here (N8/O3).*

### 6. Which parts should remain **observatory-specific**?

Everything a `DatasetSpec` holds — because it encodes a *judgement about a specific source*, not reusable mechanism: the declared source of truth and acquisition path (a Director one-way door, per DR-0003); field mappings and structural checks (a source's shape); the **uncertainty-class assignment and any crosswalk** (a Methodology act — the honest reading of what the number *is*); the derivation grains; the Place identities and geography; the indicator/variable definitions and units; and the dataset's honest gaps. These are the Water Atlas's calls, not the platform's, and must stay where a reviewer can argue with them.

---

## 4. What the model demonstrated (both datasets, one query grammar)

`npm run pipeline -- <dataset>` ends with a canonical-model demonstration. The same six canonical properties hold on both, which is the point:

- **M1 (the atom)** — one Observation carries value + unit + class + period + place + provenance, for rainfall and for storage alike.
- **M5 (two clocks)** — reference period (`2010-06-01 .. 2011-05-31`) vs. vintage (`retrieved_at`), kept apart on both.
- **M3/M7 (class travels honestly)** — rainfall: 470/470 `estimated`, crosswalk `measured → estimated`, 0 remain measured. Reservoir: 1056/1056 `measured`, **1056/1056 provenance rows carry no crosswalk** — M7 shown *dormant*, the exact counterpoint.
- **P3 (provenance in one join)** — rainfall resolves to WSA-S-04/05 (IMD); reservoir to WSA-S-10 (CWC); both via route WSA-S-22, never terminating at the aggregator.
- **N4 (gaps are gaps)** — rainfall drops 652 NA windowed rows as gaps; reservoir drops 39 NA reservoir-days as gaps (an unreported reservoir is not an empty one), never zero-filled.

---

## 5. Honest notes (N4 — a gap is reported as a gap)

- **Ujjani (Bhima) reports a constant 1.517 BCM every day of the water year** — exactly its live capacity at FRL. This is almost certainly a source artifact (storage pinned to capacity), not a reservoir that never moved. It is surfaced, not smoothed or dropped; the pipeline launders nothing. A quality flag for this pattern is a candidate Stage-2 check for a later slice.
- **Reservoir → state/district is asserted, not sourced.** The CWC resource carries no administrative geography; `state = Maharashtra` comes from domain knowledge. Any future reservoir-to-district reallocation would itself fire M7 (measured → estimated) — recorded in the reservoir spec's gaps and consistent with DR-0003.
- **The monitored-reservoir set grows across CWC editions** (150→155→161→166). This slice fixes a 3-reservoir set for one water year, so the discontinuity does not bite here, but it is carried forward as a known gap, never averaged across spans (Principle 8).
- **Publication remains blocked for both** (INV-8): DR-0003 unsigned; per-resource GODL labels unconfirmed. This is a build, not a release.

---

## 6. Handoff

**Status:** B02 complete. The B01 architecture is validated: it carried a structurally inverse dataset with **zero** change to its canonical model, **zero** regression to IMD (byte-identical id), and a clean engine/spec seam. The refactor removed three premature generalizations (mandatory crosswalk, flow-only grains, narrow period type) and one hardcoded place kind, replacing them with faithful readings of data-model.md.
**What changed:** `canon.ts` split to frozen-canon-only; `types.ts` widened faithfully (global period types, nullable crosswalk link); Stages 0–3 generalized to a `DatasetSpec`; `lib/places.ts` removed (place identity is now per-spec); IMD extracted to `datasets/rainfall/spec.ts`; CWC added as `datasets/reservoir/spec.ts`; a dataset registry, per-dataset scripts, and per-dataset demonstrations added.
**Open questions / decisions needed (unchanged by this session):** the analytical **spine** DR (district geometry; and now reservoir point geometry + reservoir→district linkage); **DR-0003 signature**; **per-resource GODL license** confirmation; whether the **`DatasetSpec` engine** is promoted to the studio playbook (recommendation §3.5).

*End of B02. Nothing here is published; the architecture is proven, and the next dataset is now one spec file away.*

# Water Security Atlas — Build Pipeline & Implementation Architecture

**Artifact:** `docs/build-pipeline.md`
**Position in the lifecycle:** **Phase 5 (Build)** — the working product *and* "the mechanics of its update… designed here, not improvised in Phase 8" (`workflow.md`; `roles.md`, Product Engineer). The **raw→dataset** stages (0–3) are the Data Engineer's territory; the **dataset→reader** stages (4–7) are the Product Engineer's; the seam between them is named explicitly. Commissioned by the Product Director.
**Drafted by:** Engineering-architecture session, working through the Delivery/Evidence seats, for the Product Director.
**Date:** 4 July 2026
**Canon:** Written against the studio canon consolidated in `../public-data-lab/studio/` on 2026-07-04 — `philosophy.md`, `workflow.md`, `roles.md`, `architecture.md`, `data-model.md`, `technology.md`. Precedence: **canon → Mandate → Charter → Methodology → Design Brief → this document.**

> **Status:** **PARKED — Phase 5 design produced ahead of phase, at the Product Director's explicit instruction (2026-07-04).** The workflow gates Build behind a passed Ground gate (M1), a Methodology (Phase 3), and a Design Brief (Phase 4), **none of which is complete.** This document is therefore an **engineering architecture and an input to Build — not a built product and not frozen.** It is consistent with the canon and with DR-0003, and it is deliberately scoped to the **first vertical slice** (Availability via surface water) as its worked example, generalizing where noted. It builds no speculative infrastructure (T6): every component named is one the slice actually needs.
> **What changed:** First draft of the end-to-end build pipeline — source publication to district page.
> **Open dependencies (must resolve before this is built):** the analytical **spine** Decision Record (District; GIS + Director); the **Methodology** (Phase 3), which *is* Stage 2; the **Design Brief** (Phase 4), which constrains Stages 4–5; the **verification-status** home (Register §11K); per-resource **GODL license** confirmation (§11A, blocks publication).
> **Canon enforced:** T1–T8, D1–D6, M1–M8, Principles 3/4/8/9 — mapped explicitly in §11.

---

## 0. What this is, and the one rule it obeys

This is the **implementation architecture** for turning an official Indian water-data publication into a district page a citizen can read and check. It names stages, artifacts, storage formats, validation gates, and the provenance and snapshotting mechanics — in enough detail that an engineer can build it, and in none of the detail that is code.

Everything below is one canonical sentence made operational (`technology.md`, T5):

> **The build *is* the Methodology, executed.** The path from a raw Source to a district page is a **deterministic, re-runnable pipeline**. A data update (Phase 8) is a *re-run*, never a rewrite. Every output is an **immutable, dated artifact**; change *mints* a new artifact and never mutates an old one (`data-model.md`, M4).

Two consequences govern the whole design. **Static-first (T1):** all real work happens at build time; the reader is served immutable files from the edge, never a live query against a source-of-truth store. **The durable layer never depends on the operational one (T2):** the things that compound — raw snapshots, processed data, provenance — live in open portable formats (Parquet, SQLite, PMTiles, static JSON, Markdown-in-Git) that would survive Cloudflare disappearing tomorrow; Cloudflare is only *where they run*.

**The worked example (the slice, per DR-0003).** A reader opens `/<district>` — say Pune — and meets a short Availability *Story*: this water year's **rainfall** (area-weighted to the district → *estimated*, with departure from normal) and the nearest monitored **reservoir(s)'** live **storage** (*measured*, % of live capacity, this week) — each figure showing its uncertainty class and vintage, each one action from its source. Sources of truth: **IMD** (WSA-S-04/05) and **CWC** (WSA-S-10).

---

## 1. The design invariants this pipeline must never violate

Drawn from canon; cited so a reviewer can check each is honored (§11 maps where):

- **INV-1 — The Observation is the atom** (`data-model.md`, M1). Every published number is one Observation: one measure, one place, one period, one value, carrying its unit, its uncertainty class, and its provenance. Nothing publishes that cannot be reduced to Observations.
- **INV-2 — Provenance and uncertainty are attributes of the fact, not the display** (M3, D4, T4). They are *born in the pipeline*, carried in the data itself, and travel to the reader's eye unstripped. A figure without a resolvable source is **not built**, let alone shown ("data we cannot cite is data we do not use").
- **INV-3 — Class never strengthens; reallocation degrades it** (M3, M7). Area-weighting a *measured* gridded value onto a district is a value-reallocating crosswalk, so the district figure is **estimated**, not measured. Combining classes takes the weakest.
- **INV-4 — Two clocks, always separate** (M5). Every Observation carries its **reference period** (what the value is *about*, on a declared calendar) distinct from its **vintage** (when we came to know it, carried by the Dataset Version).
- **INV-5 — Change mints, never mutates** (M4, Principle 9). A restated upstream figure becomes a *new Observation in a new Dataset Version*; the old is retained as valid history.
- **INV-6 — No silent spatial lie** (`roles.md`, GIS; M7). Joining data of one boundary vintage to another requires a declared Crosswalk carrying its own error; a stale boundary under current data does not build.
- **INV-7 — Determinism** (T5). Re-running the pipeline on the same raw snapshots yields byte-identical Observations. Non-determinism is a build failure.
- **INV-8 — License gate** (§6.4, §11A). An unknown per-resource license blocks *publication* of a derived figure (not ingestion or processing). The slice ships only once its GODL labels are confirmed.

---

## 2. The pipeline at a glance

```
   OFFICIAL SOURCE PUBLICATION            e.g. CWC weekly reservoir bulletin (Thu) ·
   (external, volatile edge — D1)              IMD gridded-rainfall annual extension ·
        │  cadence from the Source Register       IMD district rainfall monitoring
        ▼
 ┌─ STAGE 0 · ACQUIRE + RAW-SNAPSHOT ────────────────────────────────────────────┐
 │  fetch via declared acquisition path (GODL mirror; primary = origin)           │
 │  → RAW SNAPSHOT (byte-exact, hashed, dated)  + RETRIEVAL MANIFEST              │  R2 raw/  (immutable)
 │  the MEMORY DUTY made mechanical — upstreams overwrite; we never do            │
 └───────────────┬────────────────────────────────────────────────────────────────┘
                 ▼   VP1 · structural validation
 ┌─ STAGE 1 · PARSE → STAGE ─────────────────────────────────────────────────────┐
 │  faithful extraction to columnar form; every row stamped with raw-snapshot hash│
 │  → STAGING DATASET (Parquet)                                                   │  R2 staging/
 └───────────────┬────────────────────────────────────────────────────────────────┘
                 ▼   VP2 · semantic + provenance validation
 ┌─ STAGE 2 · RECONCILE + DERIVE  (= the Methodology, executed) ──────────────────┐
 │  units · calendars · reconcile conflicts (stated, never averaged) ·            │
 │  spatial area-weight to district (Crosswalk) · assign uncertainty CLASS        │  DuckDB (+spatial),
 │  → OBSERVATIONS (the atoms) + PROVENANCE records                               │  build-time, in CI
 └───────────────┬────────────────────────────────────────────────────────────────┘
                 ▼   VP3 · version integrity + reproducibility
 ┌─ STAGE 3 · MINT DATASET VERSION  (snapshot the processed data) ────────────────┐
 │  immutable, dated (Methodology + canon/model/stack versions)                   │
 │  → DATASET VERSION (Parquet) + DATA DICTIONARY + PROVENANCE INDEX              │  R2 datasets/ (durable,
 │  change mints, never mutates (M4)                                              │  off-Cloudflare backup)
 └───────────────┬────────────────────────────────────────────────────────────────┘
                 ▼   VP4 · presentation integrity (D4)
 ┌─ STAGE 4 · COMPILE READER ARTIFACTS  (build-time projection, T1) ──────────────┐
 │  per-district JSON (value+unit+class+vintage+CITATION) · catalog · tiles · index│  static JSON, SQLite→D1,
 │  → DISTRICT PAYLOADS · CATALOG · PMTILES · SEARCH INDEX                         │  PMTiles (R2)
 └───────────────┬────────────────────────────────────────────────────────────────┘
                 ▼   VP5 · Prove-gate rehearsal (quality-standards subset)
 ┌─ STAGE 5 · STATIC SITE BUILD  (Next.js static-first) ──────────────────────────┐
 │  prerender every district/theme/seam/source page; interactivity as islands;    │  content-hashed
 │  uncertainty class encoded in TS types (T4)                                    │  HTML/CSS/JS
 │  → BUILT STATIC SITE                                                            │
 └───────────────┬────────────────────────────────────────────────────────────────┘
                 ▼   Git-driven, preview-per-branch
 ┌─ STAGE 6 · DEPLOY ──►  STAGE 7 · SERVE ────────────────────────────────────────┐
 │  atomic promote · rollback = redeploy   │  reader loads /<district> from edge   │  Pages/Workers · CDN ·
 │                                          │  cache; 1-action provenance via Worker│  D1 · R2 · KV(cache)
 └────────────────────────────────────────────────────────────────────────────────┘
                 ▲
   Arrows are dependency toward the stable core (D1). The reader depends on the build;
   the build depends on the raw snapshot; the snapshot depends on the Source. Nothing
   durable depends on Cloudflare.  UPDATE (Phase 8) = re-enter at Stage 0 and re-run.
```

---

## 3. The build stages in detail

Each stage states **purpose · inputs · transformation · output artifacts · storage format · validation point · provenance action.**

### Stage 0 — Acquire & raw-snapshot (Ingest)

- **Purpose.** Capture the upstream publication *exactly as published*, immutably and dated, before we touch it — so history survives the upstream's habit of overwriting itself (the **memory duty**, Charter §5; Principle 9; DR-draft-C). This stage is why a trend the official record erased can later be reconstructed.
- **Inputs.** A cadence trigger from the **Source Register** (CWC weekly Thursday; IMD gridded annual extension; IMD monitoring daily), and the **declared acquisition path** from DR-0003 (data.gov.in GODL resource preferred; primary agency cited as origin).
- **Transformation.** Fetch the file(s); compute a content hash; capture retrieval metadata. **No interpretation.**
- **Output artifacts.**
  - **Raw Snapshot** — the byte-exact original (NetCDF for gridded rainfall, CSV/XLS/PDF for bulletins/monitoring), content-addressed by hash.
  - **Retrieval Manifest** (JSON) — `source_register_id` (WSA-S-04/05/10), source URL, **retrieved_at** (the vintage / knowledge-time clock), upstream-declared **as-of period**, checksum, **license-as-observed**, format, byte size.
- **Storage format.** Original bytes in **R2** `raw/<source>/<retrieved_at>/` — immutable, versioned; Manifest as JSON alongside and indexed in the catalog. Durable substrate; **backed up off-Cloudflare** (recoverability, `technology.md` §14).
- **Validation point — none blocks ingestion** (we snapshot first, question later), but three facts are *recorded*: checksum, license label (unknown → flag, arms INV-8 downstream), and a format sniff (is this the expected shape?). A fetch failure retries, then alerts (Steward freshness signal).
- **Provenance action.** The Raw Snapshot + Manifest is the **root of every provenance chain**. The one-action trace a reader performs in Stage 7 ultimately terminates here.

### Stage 1 — Parse & stage

- **Purpose.** Turn the raw format into faithful columnar data **without reconciling or deriving** — a clean, typed staging layer that still means exactly what the source said.
- **Inputs.** Raw Snapshot(s) + Manifest.
- **Transformation.** Parse (NetCDF grid → cells; CSV bulletin → reservoir rows; XLS → tables) into normalized tables in **DuckDB**; stamp every row with its `raw_snapshot_hash`, `source_register_id`, `retrieved_at`, and parsed `as_of_period` + declared **calendar** (water year Jun–May / monsoon / fiscal — never silently mixed, Charter §9).
- **Output artifact.** **Staging Dataset (Parquet)**, one per source per snapshot.
- **Storage format.** **Parquet** in R2 `staging/` — columnar, compressed, portable (T2).
- **Validation point — VP1 (Structural).** Row counts within expected bounds; required columns present and typed; units present; as-of period parseable and on a declared calendar; no nulls where values are required. **Failure halts the build loud** (determinism, INV-7). Structural drift in an upstream (a changed CSV schema) is caught *here*, not silently downstream.
- **Provenance action.** Lineage stamping begins: every staged row already carries its snapshot hash.

### Stage 2 — Reconcile & derive (the Methodology, executed) · **Data/Delivery seam upstream half**

- **Purpose.** Do the hard analytical work so the reader doesn't have to (Principle 5): clean, align, reconcile, spatially compute, and **assign each figure its honest uncertainty class**. This stage *is* the Phase 3 Methodology as a deterministic program; it does not exist until the Methodology is written (see Open dependencies).
- **Inputs.** Staging Datasets; the **frozen 4-class taxonomy** (measured/estimated/modeled/projected); the **Crosswalk** (grid/point → district, carrying method + error + boundary vintage); the declared sources of truth (DR-0003).
- **Transformation.**
  - **Unit normalization & calendar alignment** — recorded conversions, never silent reinterpretation (`data-model.md`, Unit/Time Period).
  - **Reconciliation** of conflicting sources (e.g., reservoir counts differing across CWC editions) **with stated reasoning — never a silent average** (`roles.md`, Data Engineer).
  - **Spatial computation** — area-weight gridded rainfall onto district polygons; assign reservoir points to districts — via the Crosswalk. **This fires INV-3/M7: the district figure is reclassed measured → estimated.**
  - **Observation construction** — each derived value becomes an **Observation**: `value`, `unit`, `uncertainty_class`, `verification_status` (observatory-local field, Register §11K — for the slice this is *corroborated/independent*; the field exists now so slice 2's self-reported JJM data has a home), `reference_period` (Time Period), `spatial_unit` (Place @ boundary vintage), and a **Provenance** record (the derivation graph: contributing raw snapshots, Methodology version, Crosswalk id).
- **Output artifacts.** The **Observation table (Parquet)** — the atomic facts — and derived **Indicator Series** (views over Observations, not copies).
- **Storage format.** Parquet, staged as the candidate contents of a new Dataset Version. **Engine: DuckDB + spatial extension, in CI, no server** (T5).
- **Validation point — VP2 (Semantic + Provenance) — a hard mechanical gate (T4).**
  - Every Observation has a unit, a class, and **resolvable provenance**, or it is **dropped and logged** (INV-1/INV-2).
  - **No measured figure that passed through a reallocating crosswalk retains "measured"** (INV-3 automated check).
  - Every reconciled conflict has a reasoning record (no silent averaging).
  - Weakest-class rule enforced on any combination.
  - Every cross-vintage spatial join has a declared Crosswalk (INV-6); a stale boundary fails.
- **Provenance action.** Provenance records are **generated mechanically here** and are complete and internal (`data-model.md`, Provenance) — the Citation rendered in Stage 4 is their surfaced end.

### Stage 3 — Mint Dataset Version (snapshot the processed data)

- **Purpose.** Freeze the validated facts into an immutable, dated unit — the durable source-of-truth store and the versioning atom of the whole model.
- **Inputs.** The validated Observation table + Indicator Series.
- **Transformation.** Assemble into a **Dataset Version** stamped with `(dataset, build_date, methodology_version, canon_version, data_model_version, stack_version)` (T8). **Change mints, never mutates (INV-5):** if next week's CWC bulletin restates a figure, it becomes a *new Observation in a new Dataset Version*; the old remains valid history.
- **Output artifacts.**
  - **Dataset Version (Parquet)** — canonical processed data, immutable, content-addressed.
  - **Data dictionary** — the Variables, their Indicator bindings, units, classes (the downstream interface).
  - **Provenance index** — resolvable lineage per Observation.
- **Storage format.** **Parquet in R2** `datasets/<dataset>/<version>/` — the durable substrate, **independently backed up off-Cloudflare** (so the source-of-truth data survives even the platform). Dictionary as Markdown/JSON in Git.
- **Validation point — VP3 (Version integrity + reproducibility).** The version is immutable and content-addressed; **both clocks present on every Observation** (INV-4); the version records its Methodology/canon/model/stack versions; and the **reproducibility check** — re-running Stages 1–3 on the same Raw Snapshots yields **byte-identical** output (INV-7). This is the canon's literal sense of *runnable* (Phase 3 gate).
- **Provenance action.** The Dataset Version is the object a Citation resolves *to* for vintage; the Provenance index is what the Stage-7 trace walks.

> **The seam.** Stages 0–3 are the **Data Engineer's** raw→dataset pipeline; their sole downstream contract is the **Dataset Version + data dictionary**. Stages 4–7 are the **Product Engineer's** and consume *only* that contract — never the raw or staging layers, never reshaping the data (`roles.md` boundary). A dataset that cannot support the design is reported back, not quietly reshaped.

### Stage 4 — Compile reader artifacts (build-time projection)

- **Purpose.** Project the immutable Dataset Version into the few reader-facing forms — at build time, so the reader is served files, not queries (T1).
- **Inputs.** Dataset Version (Parquet) + data dictionary + provenance index. **Shape constrained by the Design Brief** (Phase 4 — which indicators, which default framing); until it exists, Stage 4's output shape is provisional.
- **Transformation.** Emit, per artifact:
  - **Per-district JSON** — for each district, its slice Observations, each embedding `value + unit + uncertainty_class + verification_status + reference_period + vintage + Citation` (the reader-facing, one-action reference to Source at vintage). This is what a district page prerenders from.
  - **Read-optimized catalog (SQLite → D1)** — indicator registry, place directory, Source Register metadata, vintage index; the queryable metadata for search and provenance lookups.
  - **PMTiles** — district choropleth tiles, single-file open-spec archive **carrying its own boundary vintage**, served from R2 by range request.
  - **Prebuilt search index** — static inverted index for the place resolver and question routing, shipped as a static asset (T6: no search server).
- **Storage format.** static **JSON** (durable), **SQLite/PMTiles** (durable) → hosted on R2 / D1 / Pages.
- **Validation point — VP4 (Presentation integrity / D4).** Every figure in every JSON carries its **class + a reachable Citation** — a figure without one **fails the build** (Principle 3). **No class is stronger than in the Dataset Version** (D4/INV-2). Estimated figures are flagged estimated. **Tile boundary vintage matches data vintage** (INV-6). **Harm floor respected** — no sub-district figure the Director's harm review hasn't cleared (Principle 10; district is cleared for this slice, village is not).
- **Provenance action.** The **Citation** is rendered here from the Provenance index — the surfaced, human-legible end of the chain the reader touches.

### Stage 5 — Static site build (Next.js, static-first)

- **Purpose.** Compile the argument into immutable pages a reader meets in their first minute (Principle 2), built for the decade (Principle 9).
- **Inputs.** District JSON + catalog + PMTiles + search index + the **Platform's shared component library** (charts, maps, provenance affordances, uncertainty markers) — governed by the Design Brief and `design-principles.md`.
- **Transformation.** **Prerender every page at build time** (district, theme, seam, source) into immutable static HTML/CSS/JS; ship client JS **only as islands** for genuinely interactive views (a zoomable map, a brushable chart). **TypeScript encodes uncertainty class as types** so a figure cannot be rendered without its class (T4). Content-hash all assets.
- **Output artifact.** The **built static site** — immutable, content-addressed.
- **Storage format.** Static assets on **Cloudflare Pages / Workers Static Assets**; referenced JSON & PMTiles on R2; catalog on D1.
- **Validation point — VP5 (Prove-gate rehearsal — the mechanical subset of `quality-standards.md`).** Build is clean; **every on-page figure traces to source in one action** (mechanical check on rendered output); light/dark + small-screen + a11y (contrast, semantic markup); **the default surface is a Story, never a bare dashboard** (D5); the first district page passes a first-minute read. (The *full* seven-condition Prove gate is Phase 6, adversarial and human-signed — this stage only enforces what a build can enforce.)
- **Provenance action.** The one-action "source & method" affordance is wired to the Stage-7 Worker endpoint.

### Stage 6 — Deploy (Git-driven, immutable, preview-per-branch)

- **Purpose.** Put a reproducible artifact on the edge, reviewably and reversibly.
- **Transformation.** Build from a **Git commit**; **per-branch preview deployment** (the Reviewer runs Prove against a real URL; the Director sees the actual product before signing — Phases 6–7); promotion to production is **atomic**; **rollback = redeploy a previous known-good build**, never a live repair. Config is Wrangler-declared (reproducible). The deploy records its Dataset Version and stack version.
- **Output.** The live observatory at the edge.
- **Validation point.** Deploy is gated on a **signed Gate Record** (Phase 6, human — N2) before production promotion; previews need no gate. **License gate (INV-8):** production promotion of any figure is blocked until its GODL label is confirmed.

### Stage 7 — Serve (a reader loads a district page)

- **Purpose.** Answer the district's water question in the first minute, and let anyone check it.
- **Transformation.** Reader requests `/<district>` (e.g., `/pune`) → served as **immutable prerendered HTML from the Cloudflare CDN edge cache** — fast, global, cheap. The page already answers (default Availability Story, zero configuration — Principle 2). Rainfall shows *estimated* + water-year vintage + departure; reservoir storage shows *measured* + this week's vintage. **Map tiles stream from PMTiles on R2 via range requests to MapLibre.** **KV** serves hot derived lookups — **never a source of truth** (a lost KV entry is a rebuild, T2). No reader account, no tracking (§8).
- **The one-action provenance trace.** From any figure, "source & method" hits a **Worker** that resolves `Citation → Source Register entry (WSA-S-…) → Raw Snapshot at its vintage`, closing the loop back to Stage 0. The reader never has to trust us; they can always reach the source.
- **Validation point.** Runtime is read-only over immutable artifacts; correctness was fixed at build. Observability watches health/freshness/errors/cost (§10).

---

## 4. Artifact catalogue

| # | Artifact | Produced in | Format | Mutability | Home |
|---|---|---|---|---|---|
| A1 | **Raw Snapshot** | 0 | original bytes (NetCDF/CSV/XLS/PDF) | immutable | R2 `raw/` (+ off-CF backup) |
| A2 | **Retrieval Manifest** | 0 | JSON | immutable | R2 + catalog |
| A3 | **Staging Dataset** | 1 | Parquet | rebuildable | R2 `staging/` |
| A4 | **Observation table** | 2 | Parquet | rebuildable → frozen at A5 | build workspace |
| A5 | **Dataset Version** | 3 | Parquet | **immutable, dated** | R2 `datasets/` (+ off-CF backup) |
| A6 | **Data dictionary** | 3 | Markdown/JSON | versioned | Git |
| A7 | **Provenance index** | 3 | JSON/columnar | immutable with A5 | R2 / D1 |
| A8 | **Per-district JSON** | 4 | static JSON | immutable (content-hash) | R2 / Pages |
| A9 | **Catalog** | 4 | SQLite → D1 | rebuildable | D1 |
| A10 | **PMTiles** | 4 | PMTiles (open spec) | immutable, dated | R2 |
| A11 | **Search index** | 4 | static inverted index | rebuildable | Pages |
| A12 | **Built static site** | 5 | HTML/CSS/JS (content-hashed) | immutable | Pages/Workers Assets |
| A13 | **Deploy** | 6 | Wrangler config + build id | immutable, dated | Cloudflare |

**Durable (owns the meaning):** A1, A2, A5, A6, A7, A8, A10 — open formats, portable, backed up off-Cloudflare. **Operational/rebuildable:** A3, A4, A9, A11, A12 — reconstructible from the durable set by re-running the pipeline (T2).

---

## 5. Storage formats & the two substrates (`technology.md`)

| Concern | Durable format (what compounds) | Operational host (where it runs) |
|---|---|---|
| Raw & processed tabular | **Parquet** (+ original bytes for raw) | **R2**, versioned |
| Metadata / catalog | **SQLite** | **D1** at the edge |
| Map tiles | **PMTiles** (single-file, dated) | **R2** + range-request Worker |
| District payloads | **static JSON** | **R2 / Pages** |
| The product | **static HTML/CSS/JS** | **Pages / Workers Static Assets** |
| Docs, dictionary, Decision Records | **Markdown in Git** | **GitHub + CI** |
| Hot derived lookups | (reconstructible cache only) | **KV** — never source of truth |

The rule to read off it: **formats outlive tools.** Parquet outlives DuckDB, SQLite outlives D1, PMTiles outlives MapLibre, static HTML outlives Next.js. We standardize on tools for productivity and on formats for survival.

---

## 6. Validation points (the build's gates)

| Gate | Stage | Checks | On failure |
|---|---|---|---|
| **VP1 Structural** | 1 | schema, types, units present, row-count bounds, calendar declared | halt build |
| **VP2 Semantic + Provenance** | 2 | unit+class+resolvable provenance per Observation; M7 reclass; reconciliation reasoning; weakest-class; declared crosswalk | drop+log figure / halt |
| **VP3 Version integrity + reproducibility** | 3 | immutable+content-addressed; two clocks; versions stamped; **byte-identical re-run** | halt build |
| **VP4 Presentation integrity (D4)** | 4 | class+Citation on every figure; no class strengthening; estimated flagged; tile vintage = data vintage; harm floor | fail build |
| **VP5 Prove-gate rehearsal** | 5 | one-action provenance on rendered pages; light/dark/small-screen/a11y; Story-not-dashboard default; first-minute | fail build |
| **License gate (INV-8)** | 6 | per-resource GODL label confirmed | block production promotion |
| **Prove gate (human)** | (Phase 6) | the seven conditions, adversarial, signed | route to owning phase |

The build enforces the **mechanical** conditions; the human **Prove gate** (Phase 6) enforces the rest. No build promotes to production without a signed Gate Record (N2).

---

## 7. Provenance preservation — the unbroken chain

Every figure a reader sees resolves, in one action and then all the way down, along an immutable chain:

```
 district-page figure (estimated rainfall, water year 2025)
   └─▶ Citation            (reader-facing, rendered Stage 4)
        └─▶ Provenance      (derivation graph, generated Stage 2)
             ├─▶ Methodology version   (which transforms, which crosswalk)
             ├─▶ Crosswalk id          (method + error + boundary vintage)
             └─▶ Raw Snapshot(s) @ vintage   (Stage 0, byte-exact, hashed)
                  └─▶ Source Register entry (WSA-S-04)  ─▶ upstream URL
```

Every link is **immutable and dated**; **no stage may strip it** (D4/INV-2). A figure whose chain does not terminate at a real Raw Snapshot **is never built** (INV-1). This is Principle 3 — *"every figure traces to its source in one action"* — realized as data structure rather than good intention.

---

## 8. Snapshotting & memory — three immutable layers

The observatory's "memory is a duty" (Charter §5; Principle 9) is kept by **three retained snapshot layers**, none ever overwritten:

1. **Raw Snapshot (Stage 0).** The byte-exact upstream, preserved *because upstreams overwrite themselves* (CWC's weekly bulletin, JJM's dashboard). This is how a trend the official record erased is later reconstructable — the observatory's distinctive public good.
2. **Dataset Version (Stage 3).** The immutable, dated processed data. A restatement mints a new version; the old persists, so *"what did we believe last year that we corrected this year?"* stays answerable (two clocks, M5).
3. **Deploy (Stage 6).** The immutable, content-addressed built site; rollback is redeploying a prior one.

Layers 1 and 2 (durable) are **backed up off-Cloudflare** so the source-of-truth survives the platform. The acid test (`technology.md` §14): **any district page can be reconstituted from Git + the raw snapshots + the pipeline, on infrastructure that is not Cloudflare.** The same property makes a *dignified sunset* trivial — freeze the last build as static files, hostable correctly and cheaply, effectively forever.

---

## 9. The update path (Phase 8) is the pipeline re-run

When CWC publishes next Thursday: Stage 0 mints a **new Raw Snapshot**; Stages 1–3 re-run and mint a **new Dataset Version** (last week's retained); Stages 4–5 regenerate artifacts; Stage 6 redeploys. **No figure is ever hand-edited.** The reader can still reach last week's vintage. Cadence and latency come from the **Source Register**; a source past its cadence is a monitored **freshness alert**, turning the Steward "still true?" audit into a signal rather than a memory. This — the update designed as a first-class re-run, exercised once before the gate — is the decade the canon demands, reduced to a command.

**Observability (privacy-respecting, §12/T12):** health & freshness, build/error alerts, cost. Reader analytics, if any, are aggregate — we measure whether people *understood*, not whether they *stayed*.

---

## 10. Where each canon rule is enforced (audit map)

| Canon rule | Enforced at |
|---|---|
| P3 provenance one action / D4 non-strippable | Stage 2 (born), 4 (Citation), 7 (trace); VP2, VP4 |
| P4 uncertainty honest / 4-class taxonomy | Stage 2 class assignment; VP2 |
| M7 reallocation degrades class | Stage 2 crosswalk; VP2 (measured→estimated automated check) |
| M4 change mints, never mutates / P9 | Stage 3 Dataset Version; §8 |
| M5 two clocks | Stage 0 (vintage) + Stage 2 (reference period); VP3 |
| INV-6 no silent spatial lie | Stage 2 declared Crosswalk; VP4 tile-vintage check |
| T1 static-first | Stages 4–5 build-time projection + prerender |
| T2 durable ≠ operational | §5 substrate split; off-CF backup |
| T5 build = Methodology, deterministic | Stage 2–3; VP3 byte-identical re-run |
| P2 default answers on arrival / D5 Story | Stage 5; VP5 |
| P10 do no harm (harm floor) | Stage 4; VP4 |
| License (§6.4/§11A) | Stage 6 license gate |
| Verification status (Register §11K) | Stage 2 field provisioned (observatory-local) |

---

## 11. What this architecture does *not* decide (open dependencies)

Honest boundaries — each belongs to a phase not yet complete:

- **The analytical spine** (District vs. groundwater assessment unit) and its Crosswalk error — GIS + Director Decision Record (still required to close Ground, M1). Stage 2's spatial step assumes District (Charter §4) but is not authorized until the DR is signed.
- **The Methodology (Phase 3)** — Stage 2 *is* the Methodology; this document specifies its *shape and gates*, not its transforms. It cannot be built until the Methodology is written.
- **The Design Brief (Phase 4)** — constrains Stages 4–5 (which indicators, which default framing, the component grammar). Until it exists, the district-payload shape and page structure are provisional.
- **The verification-status home** (Register §11K) — the field is provisioned in Stage 2; whether it is ratified into the canon (`data-model.md`) or held observatory-local is the Director's, before slice 2 (self-reported JJM) is built.
- **Per-resource GODL license confirmation** (§11A) — blocks Stage 6 production promotion, not the build.
- **Canon ratification** — `architecture.md`, `technology.md`, `data-model.md` are themselves *proposed/unratified*; this pipeline instantiates them provisionally and is subordinate to them once ratified.

---

## 12. Handoff

**Status:** First complete draft of the end-to-end build pipeline, source publication → district page, scoped to the Availability surface-water slice and generalizing. Parked as a Phase-5 input to Build, produced ahead of phase at the Director's instruction; consistent with the canon and DR-0003; no code.
**What changed:** Document created.
**Open questions / decisions needed:** the six open dependencies in §11 — chiefly the spine DR, the Methodology (Stage 2), and the Design Brief (Stages 4–5), which must exist before this is built.
**For the studio (recommendation, not a rule change):** the stage/artifact/validation-point structure here is largely domain-neutral and is a candidate for promotion to a shared **"observatory build-pipeline" playbook** (`../public-data-lab/playbooks/`, currently empty), so the next observatory inherits it (Operating Principle 3). Flagged for promotion, not promoted here.

*End of document. Nothing herein is frozen. This architecture waits on the Methodology and the Design Brief to become the atlas's buildable pipeline.*

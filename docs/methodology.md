# Water Security Atlas — Methodology

**Artifact:** `docs/methodology.md` · **Version:** `wsa-methodology-v0.1.0-slice1` (slice 2 — reservoir storage, `wsa-methodology-v0.1.0-slice2` — is recorded in [`migration-b01-to-b02.md`](migration-b01-to-b02.md))
**Position in the lifecycle:** **Phase 3 (Reconcile)** — "the living, versioned account of exactly how raw Sources become the published Dataset" (`workflow.md`; `roles.md`, Data Engineer). Owned (drafted) by the Data Engineer seat; the Product Director is accountable.
**Canon:** Written against the studio canon consolidated in `../public-data-lab/studio/` on 2026-07-04 — `philosophy.md`, `workflow.md`, `roles.md`, `architecture.md`, `data-model.md`, `technology.md`. Precedence: **canon → Mandate → Charter → this Methodology → Design Brief → build-pipeline.md → the pipeline code.**

> **Slice 2 (B02) note.** A second dataset — **CWC reservoir storage** (WSA-S-10; DR-0003 #2), the structural inverse of rainfall (a *measured stock at a point*, no crosswalk) — now runs through the **same** engine. Its methodology, and how the architecture evolved to carry it without changing this slice's output, are documented in [`migration-b01-to-b02.md`](migration-b01-to-b02.md). This document (slice 1) remains the rainfall record; §1–§10 below are unchanged.
>
> **Status:** **First implemented slice — real data, not for publication.** The first end-to-end pipeline is built and runs on **real IMD data** for one vertical slice (rainfall × district). It is consistent with the canon, DR-0003, and `docs/build-pipeline.md` (Stages 0–3 of that design). **Publication is blocked** (INV-8: DR-0003 unsigned; GODL per-resource label unconfirmed) — this Methodology documents a *build*, not a release.
> **What changed:** Created. Documents the acquisition → validation → normalization → provenance → Parquet → DuckDB → query pipeline for the rainfall × district slice, executed on real data.gov.in IMD data.
> **Open questions / decisions needed:** the analytical **spine** Decision Record (district geometry source of truth; GIS + Director); **DR-0003 signature**; **per-resource GODL license** confirmation; whether the **verification-status** field is ratified into canon or held observatory-local.
> **Canon enforced:** M1, M3, M4, M5, M7, D4, N1, N4; T1/T2/T4/T5/T8; Principles 3, 4, 8, 9. Mapped in §8.

---

## 1. What this slice is, and why it is the smallest viable one

The observatory's charter question — *"Is my district's water secure… and how would we know?"* — begins with **availability**, and availability begins with **rainfall**. This slice implements the single narrowest vertical that still exercises **every** piece of the canonical machinery end to end:

> **District rainfall, from a real IMD source, as canonical Observations — each carrying its unit, its uncertainty class, its provenance, and its two clocks — reproducibly, and queryable through the canonical data model.**

It deliberately builds **only** Stages 0–3 of `docs/build-pipeline.md` (raw → Dataset Version), the **Data Engineer's** territory. It builds no web application, no dashboard, no reader-facing surface (Stages 4–7, the Product Engineer's) — those wait for a Design Brief (Phase 4).

## 2. Sources (per the Source Register and DR-0003)

| Role | Source | Register id | Notes |
|---|---|---|---|
| **Source of truth** | IMD district rainfall from the **IMD GRID MODEL** (0.25° gridded product areally averaged to districts; Pai et al., 2014) | **WSA-S-04** (+ companion **WSA-S-05**) | The provenance terminus. |
| **Access route** | data.gov.in Open Government Data Platform (GODL-India) | **WSA-S-22** | A *route*, never the terminus (`data-model.md`, Provenance §5.1). |

- **Live resource acquired:** data.gov.in resource `a6007b2f-eed3-4a68-a321-d2d563d52bb2` ("Rainfall", `agency_name = "IMD GRID MODEL"`), fields `_state_, district, date, year, month_, avg_rainfall, agency_name, basin, subbasin`.
- **Declared source of truth** follows **DR-0003** (Proposed): rainfall → IMD. Provenance resolves to IMD; data.gov.in is recorded only as the access route.
- **License:** the per-resource GODL label was **not confirmable** this session (portal 403, as the Source Register already recorded). Per **INV-8**, this blocks *publication*, not the build.

## 3. Slice scope (declared, small on purpose)

- **Spatial:** Maharashtra; districts **Pune, Nashik, Nagpur** (real IMD district names → canonical Places `in-mh-pune`, `in-mh-nashik`, `in-mh-nagpur`, level `admin-2`).
- **Temporal:** **water year 2010** (Charter §9: Jun 2010 – May 2011), pulled as `year ∈ {2010, 2011}` and windowed to `[2010-06-01, 2011-05-31]`.
- **Grain emitted:** **daily** Observations (the honest atom) and **monthly** Observations (a coverage-flagged accumulation). A single water-year *total* is **not** emitted — coverage is too sparse to sum honestly (§5).

## 4. The pipeline (acquisition → validation → normalization → provenance → Parquet → DuckDB → query)

Executed as one deterministic, re-runnable command — `npm run pipeline` — because **the build *is* the Methodology, executed** (`technology.md` T5). Each stage reads a durable artifact and writes one.

| Stage | Does | Validation gate | Output |
|---|---|---|---|
| **0 · Acquire** | Real HTTPS GET from the data.gov.in GODL datastore, paginated over the slice's `(district, year)` filters. Records captured faithfully as NDJSON in canonical order. | (snapshot first, question later) | **Raw snapshot** (`data/raw/…/snapshot.ndjson`, content-addressed) + **Retrieval Manifest** |
| **1 · Parse** | Parse NDJSON → typed columnar rows; strip the date's ingestion-time component; `"NA"` → `null` (a **gap**, not a zero). Stamp each row with its raw-snapshot hash. | **VP1 Structural** — required fields present & typed, dates parse, values non-negative, scope matches | **Staging Parquet** |
| **2 · Reconcile & derive** | DuckDB windows, **collapses duplicate rows** (stated rule), and derives **daily** and **monthly** figures. Every figure stamped with its uncertainty **class** and complete **Provenance**. | **VP2 Semantic + Provenance** (hard) — unit + class + resolvable provenance on every Observation; M7 reclass; conflict check; coverage sanity | **Observations + Provenance** |
| **3 · Mint** | Assemble the immutable, **content-addressed** Dataset Version; write all canonical tables as Parquet + data dictionary + manifest. | **VP3** — two clocks present; versions stamped; deterministic Parquet round-trip | **Dataset Version** (`data/datasets/district-rainfall/v1-…/`) |
| **Query** | Load the Dataset Version into DuckDB; six queries demonstrate the canonical model (§7). | — | stdout report |

The engine throughout is **DuckDB** over **Parquet** (`technology.md` §4). The pipeline language is **TypeScript** (T4).

## 5. Transformations & reconciliation reasoning (stated, never silent)

- **Unit.** Rainfall is `mm` throughout (the source's unit; the Indicator's canonical unit). No conversion.
- **NA handling (N4).** `avg_rainfall = "NA"` is a **gap**. It is dropped, never coerced to `0` and never interpolated. Of 8,235 raw rows in the window, **6,780 were NA gaps**.
- **Duplicate collapse (roles.md — never silently average).** The source emits many duplicate rows per `(district, date)`. Rule: drop NA; among the remaining, **the distinct non-null values must agree** — if two ever conflicted, the build **halts** (VP2) demanding stated reasoning. In this slice **0 conflicts** occurred; identical duplicates were collapsed to one value.
- **Daily derivation.** One deduped value per `(district, day)` → one daily Observation.
- **Monthly derivation.** Sum of daily values **over observed days**, carrying `coverage_days / days_in_month`, `coverage_fraction`, and `is_complete`. An incomplete month is **flagged, not extrapolated** — e.g. Pune 2010-06 is `4/30` days = 5.7 mm (a true statement about 4 observed days, not a claim about June).
- **No annual total.** Summing sparse daily coverage into a water-year figure would misstate it; the annual grain is **deferred** until coverage supports it (a stated honesty choice, not an omission).

## 6. Uncertainty class assignment (the frozen taxonomy, applied — N1)

The frozen taxonomy is **measured · estimated · modeled · projected** (`data-model.md`, Uncertainty). This slice applies it; it does not touch it.

- **Every figure is `estimated`.** The district value is a **grid → district areal average** — a value-reallocating crosswalk. By **invariant M7**, reallocation degrades `measured → estimated`, *regardless of who performs it*. Here the reallocation is performed **upstream** by the IMD GRID MODEL; the pipeline ingests the district average and records the reclass. The **Crosswalk** entity (`crosswalk.parquet`) declares this explicitly (`reallocates_values = true`, `class_effect = "measured → estimated (M7)"`, `performed_by = upstream`).
- **INV-3 is enforced mechanically:** VP2 asserts that **zero** Observations remain `measured` after the crosswalk. (Verified: 470/470 `estimated`, 0 `measured`.)
- **Weakest-class** holds trivially (single source); monthly sums of `estimated` dailies stay `estimated`.

## 7. The canonical model, demonstrated (`npm run query`)

The demonstration query proves each canonical property against the minted Dataset Version:

1. **M1 — the Observation is the atom.** One row carries value + unit + class + period + place + coverage + provenance.
2. **Indicator Series.** `rainfall-depth` for Pune across the water year — one Indicator, one Place, ordered in time, each point showing coverage (the real monsoon signal: Aug ≈ 218 mm at 27/31 days).
3. **M5 — two clocks.** Reference period (`2010-06-01 .. 2011-05-31`, *what the value is about*) vs. vintage (`retrieved_at` / `build_timestamp`, *when we knew it*). The reference period lives on the Observation; the vintage lives on the Dataset Version.
4. **M3 / M7 / INV-3.** All 470 Observations `estimated`; the reallocating Crosswalk shown; 0 remain `measured`.
5. **P3 — provenance in one join.** `observation → provenance` resolves to **WSA-S-04 / WSA-S-05** (IMD), route **WSA-S-22** (data.gov.in), and renders a reader-facing Citation carrying the vintage and the "PROVISIONAL — not for publication" flag.
6. **N4 — gaps shown as gaps.** Per-district monthly coverage (Nagpur 0.46, Nashik 0.69, Pune 0.51) is surfaced, not hidden.

## 8. Where each canon rule is enforced (audit map)

| Canon rule | Enforced at |
|---|---|
| **M1** Observation is the atom | Stage 2 construction; VP2 |
| **M3 / D4 / T4** provenance & class are attributes of the fact, non-strippable | Stage 2 (born in data); Parquet columns; VP2 |
| **M4 / P9** change mints, never mutates | Stage 3 content-addressed immutable Dataset Version |
| **M5** two clocks | reference period (Stage 2) vs. vintage (Stage 0/3 manifest); VP3 |
| **M7 / INV-3** reallocation degrades class | Stage 2 class = estimated; declared Crosswalk; VP2 asserts 0 measured |
| **N1** frozen taxonomy applied, not changed | `canon.ts` UNCERTAINTY_CLASSES; VP2 membership check |
| **N4** a gap is a gap | NA → null → dropped (not zero/interpolated); coverage surfaced |
| **T5 / INV-7** deterministic, re-runnable | content-addressed version; `npm run verify` (identical id across re-runs) |
| **T2** durable ≠ operational | Parquet/NDJSON/Markdown durable; DuckDB is the engine, not the store |
| **T8** every choice dated & versioned | Dataset Version stamps methodology/canon/data-model/stack versions |
| **§13** secrets never in artifacts | API key from env only; redacted from every recorded URL; `.gitignore` |
| **INV-8** license gate | Dataset Version `is_publishable = false`; publication blocked |

## 9. Known gaps (surfaced, per N4 — a gap is reported as a gap)

1. **District geometry deferred — the spine is undeclared.** Districts carry real IMD **identity** (name + `admin-2` level) but **no polygon**. The analytical-spine source of truth is a **GIS + Director one-way door** (Charter §10; Source Register §11E "No source here declares the spine"; IA OWD-4); Survey of India (WSA-S-03) is the candidate. Until then, no map, no in-pipeline spatial join.
2. **Identity crosswalk gap.** Districts are keyed by the IMD name string, not LGD/Census codes. The IMD-name ↔ LGD ↔ Census crosswalk is a GIS deliverable; the canonical `place_id`s are provisional.
3. **Publication blocked (INV-8).** DR-0003 unsigned; GODL per-resource label unconfirmed.
4. **Coverage is sparse.** The real source has real gaps; monthly figures are coverage-flagged accumulations; no annual total is emitted.
5. **Verification-status field** (Source Register §11K) is not yet exercised here (single corroborated source); it awaits slice 2 (self-reported JJM data) and a Director call on canon vs. observatory-local.

## 10. Reproducibility & the update path

- **Determinism (INV-7):** `npm run verify` re-runs Stages 1–3 twice and asserts an **identical content-addressed Dataset Version id** — and it stays identical even across full re-*acquisitions* of the same data, because the id is a pure function of data + method and carries no wall-clock (the vintage lives on the manifest, M5). Acquisition (the only non-deterministic, network boundary) is why we snapshot first.
- **Update (Phase 8) = re-run.** A newer IMD release is a fresh Stage 0 snapshot; Stages 1–3 mint a **new** Dataset Version; the old one persists as valid history (M4). No figure is ever hand-edited.

## 11. Recommendation to the studio (not a change — a proposal, per N8/O3)

The stage structure, the content-addressed-immutable Dataset Version, the determinism self-test, the key-redaction discipline, and the `Duck` Parquet helper are **domain-neutral** and are candidates for promotion to a shared **observatory build-pipeline playbook** (`../public-data-lab/playbooks/`, currently empty), so the next observatory inherits them (Operating Principle 3). Flagged for the Director to promote — not promoted here.

---

*End of v0.1.0. This Methodology grows with the observatory; a method change bumps the version and says so publicly (Principle 9). Nothing here is published; publication waits on the spine DR, DR-0003 signature, and the GODL license confirmation.*

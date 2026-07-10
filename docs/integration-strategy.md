# Water Security Atlas — Cross-Dataset Integration Strategy & Report (B03)

**Artifact:** `docs/integration-strategy.md`
**Position in the lifecycle:** **Phase 5 (Build)**, first cross-dataset capability. B01 built the first canonical pipeline (IMD rainfall); B02 proved the engine on a structurally inverse second dataset (CWC reservoirs). **B03 asks the next question: can two independent government datasets be *integrated* honestly — preserving provenance, uncertainty, Dataset Versions, and reproducibility — to answer something neither can answer alone?**
**Drafted by:** Lead Data Systems Engineer session (B03), for the Product Director.
**Canon:** Written against the studio canon in `../public-data-lab/studio/` (2026-07-04) and this repo's `docs/methodology.md`, `docs/build-pipeline.md`, `decisions/0003`, `decisions/0004`. Precedence: **canon → Mandate → Charter → Methodology → build-pipeline.md → this document.**

> **Status.** **Built, runs on real data, not for publication.** `npm run integrate` composes the two immutable Dataset Versions into an immutable integrated view and demonstrates the finding. Publication is blocked (INV-8), inherited from both inputs. This documents a *build*, not a release.
> **The one rule that governed every choice:** integrate **only** where the two datasets genuinely share a canonical dimension, and **refuse** every join that would require fabricating one. The smallest honest join beats the richest dishonest one.

---

## 1. The question neither dataset can answer alone

Availability begins with **rainfall** (the input) and is held as **reservoir storage** (the state). Each dataset answers half a question:

- **IMD rainfall alone:** *how much did it rain?* — but not whether that water was captured, stored, or how long it lasted.
- **CWC storage alone:** *how full are the reservoirs?* — but not the rainfall driver, nor whether a fill was the monsoon or a transfer.

The integrated question, answerable only by joining them:

> **In water year 2010, did the monsoon's rainfall translate into reservoir-storage recovery across Maharashtra's monitored reservoirs — and how did that stored water deplete through the following dry season?**

This is a real water-security question (it is the seasonal water balance), and it is exactly the pairing the build-pipeline's worked example anticipated (`build-pipeline.md` §0: district rainfall + monitored reservoir storage).

---

## 2. The smallest honest analytical join

### 2.1 Common dimensions — what the two datasets actually share

| Dimension | Rainfall (`district-rainfall`) | Storage (`reservoir-storage`) | Shared? |
|---|---|---|---|
| **Time** | monthly accumulations, `water-year-jun-may`, WY2010 | daily instants, same frame, WY2010 | **Yes — the join key** |
| **Space** | districts (admin-2), IMD names, **no geometry** | points (reservoirs), **no coordinates**, **no district** | **No shared Place** |
| **Indicator** | rainfall-depth (mm) | reservoir-live-storage (BCM) | No (different measures — kept separate) |
| **Class** | estimated (M7 upstream areal average) | measured (gauge, no reallocation) | No (combined by weakest-class) |

The **only** honestly shared dimension is **time**. There is **no shared Place**: districts and reservoir points are different kinds, and the reservoir→district link is explicitly **deferred to GIS** (DR-0003, `reservoirToDistrictDeferred`). Fabricating it would fire M7 and be a silent spatial lie (INV-6). So:

- **Join key (temporal):** `(water_year, reference month)` on the shared water-year-jun-may frame.
- **Spatial frame:** **one declared analytical region at the state scale** — `in-mh-monitored-availability-wy2010` ("Maharashtra — monitored surface-water availability set"). This is a **co-located comparison**, *not* a reservoir-to-district attribution. Stated on every cell and in the manifest.

### 2.2 What each side contributes (and how honesty is kept)

- **Rainfall →** `rainfall_mm_regional_mean` = mean of the district monthly accumulations (**estimated**). `rainfall_districts_reporting` and `rainfall_mean_coverage_fraction` are carried on every cell, because coverage varies month to month (Feb 2011 has **no** district reporting) — a low figure may be low coverage, not low rain. Never imputed (N4).
- **Storage →** `storage_bcm_month_end_total` = sum of each reservoir's **last observed day** in the month (**measured**). Summing stocks at an instant is dimensionally valid; the total is of the **monitored set only** (3 reservoirs ≠ Maharashtra's universe — Principle 8). `reservoirs_suspect_flatlined` flags any reservoir pinned to a single constant value all year (Ujjani/Bhima reports 1.517 BCM every day — a source artifact carried, not smoothed).
- **The signal →** `storage_delta_bcm` = month-over-month change in the total, computed **only across an identical monitored set** (else withheld, so a set change never masquerades as a storage change). The delta is the **artifact-immune** signal: a flat-lined reservoir contributes exactly 0 to it.
- **The two series are never fused** into one number with a false unit; rainfall (mm) and storage (BCM) sit side by side (Principle 8).

### 2.3 Uncertainty combination (M3)

Any month reading **both** sides carries the **weakest** of the two classes — `measured` (storage) + `estimated` (rainfall) → **`estimated`**. Enforced mechanically before minting: a cell may never claim a class stronger than its weakest present input. The one month with storage but no rainfall (Feb 2011) is `measured` — honestly, because only the measured series is present.

---

## 3. The integration strategy (how it is built)

The integration layer sits **on top of** the two ingestion pipelines and reuses their primitives; it touches **neither dataset spec nor Stages 0–3**.

```
 district-rainfall/v1-f64b25f21278   reservoir-storage/v1-c67135dcdeaf   ← two IMMUTABLE Dataset Versions
 (IMD, estimated)                     (CWC, measured)                        pinned by id + content fingerprint
        └───────────────┬───────────────────┘
                        ▼   integration/build.ts   (the integration Methodology, executed)
     TEMPORAL join on (water_year, month); ONE declared region; two series kept apart;
     composed Provenance per cell → both sides' observation_ids + Dataset Versions
                        ▼   determinism gate (rebuild → identical fingerprint, INV-7)
                        ▼   integration/mint.ts
     immutable, content-addressed integration version  ix1-<sha[:12]>
        data/integrations/rainfall-x-reservoir-availability/<id>/
          integrated_view.parquet · integration_provenance.parquet
          integration-manifest.json (pinned inputs, strategy, gaps) · data-dictionary.md
                        ▼   integration/demo.ts
     the one example query — the finding + full traceability back to IMD / CWC
```

- **Reproducible by hash.** The integration id is a pure function of `{cells, provenance, pinned inputs, integration methodology version}` — no wall-clock. A re-run mints the **same** id (`ix1-3bcaf6179a93`); the build proves it with a second independent build before minting (INV-7).
- **Change mints, never mutates (M4).** A future run against newer Dataset Versions mints a **new** integration version; the old persists.
- **Two clocks (M5).** Build carries no wall-clock; the vintage (build time) lives only on the manifest; each input keeps its own vintage.

---

## 4. The demonstration (`npm run integrate`) — real data, one query

The integrated view over WY2010 (abridged):

| month | phase | rain (mm, est.) | storage (BCM, meas.) | Δstorage | combined class |
|---|---|---|---|---|---|
| 2010-08 | southwest-monsoon | 169.7 | 3.125 | +0.953 | estimated |
| 2010-09 | southwest-monsoon | **253.7** (peak rain) | 3.718 | +0.593 | estimated |
| 2010-11 | post-monsoon | 231.6 | **3.930** (peak storage) | +0.153 | estimated |
| 2011-02 | winter | *no obs (gap)* | 3.296 | −0.271 | measured |
| 2011-05 | pre-monsoon | 0.4 | 2.496 | −0.248 | estimated |

**The finding neither dataset shows alone:**

| window | rainfall (mm) | net storage change (BCM) |
|---|---|---|
| monsoon + post-monsoon (Jun–Dec) | **1001.3** | **+1.603** |
| winter + pre-monsoon (Jan–May) | 2.1 | **−1.279** |

The monsoon's ~1000 mm of rain **fills** the monitored reservoirs (+1.6 BCM); the near-rainless dry season **empties** them (−1.3 BCM). Storage peaks in **November**, ~2 months **after** rainfall peaks in **September** — the reservoirs keep filling on inflow after the rain stops. That lag, and the fill-then-drawdown balance, is invisible in either dataset alone.

**Provenance and traceability, both preserved and demonstrated:**
- Every cell resolves in one action to **both** Sources — rainfall → IMD (WSA-S-04/05), storage → CWC (WSA-S-10), both via route WSA-S-22 (never terminating at the aggregator), with a reader-facing Citation citing both at their vintages.
- The demo resolves one contributing atom on **each** side all the way home: a rainfall `observation_id` → `district-rainfall/v1-f64b25f21278` → IMD; a storage `observation_id` → `reservoir-storage/v1-c67135dcdeaf` → CWC. **Every integrated value traces to its originating Observation and Dataset Version** (the brief's core requirement).

---

## 5. The report the brief requires

### 5.1 What was reused **unchanged**

- **The entire ingestion engine** — `lib/` (canon, types, hash, duck, datagovin, env, spec) and `stages/` (00→03). Not one line changed.
- **Both dataset specs** — `datasets/rainfall/spec.ts`, `datasets/reservoir/spec.ts`. Untouched.
- **Both immutable Dataset Versions** — consumed as-is, pinned by id + fingerprint. The integration is a *reader* of them.
- **The primitives the integration itself runs on** — `Duck` (typed Parquet I/O), `hash` (`sha256Text`/`stableStringify` content-addressing), `canon` (frozen `UNCERTAINTY_CLASSES` order → the weakest-class rule; version stamps). The B01/B02 content-addressing discipline was reused verbatim, one layer up.
- **Zero regression, proven:** `verify:rainfall` still mints `v1-f64b25f21278` and `verify:reservoir` still mints `v1-c67135dcdeaf`.

### 5.2 What required **modification**

- **Nothing in the canonical model, the engine, or either spec.** The integration is **purely additive**: a new `integration/` module and a new `data/integrations/` output tree.
- The only edited file is **`package.json`** — two new scripts (`integrate`, `integrate:query`). No behavioural change to anything that existed.

That the first cross-dataset integration required **zero** change to the ingestion architecture is itself the headline result: the canonical model (Observation + Provenance + Dataset Version + the frozen taxonomy) already carried everything integration needed to consume.

### 5.3 What new shared capability **emerged**

A **cross-dataset composition pattern**, domain-neutral and reusable:

1. **Pin** each input Dataset Version by id **and content fingerprint** (reproducible by hash).
2. **Compose** Observations across datasets on genuinely shared canonical dimensions, refusing any join that needs a fabricated one.
3. **Carry transitive provenance** — each derived figure lists the exact contributing `observation_id`s and Dataset Versions on every side, resolving home to the ultimate Sources.
4. **Combine classes by the weakest-class rule** (M3), degrade on lossy reallocation (M7), keep incommensurable series apart (Principle 8).
5. **Mint** the result as an immutable, content-addressed, two-clock artifact that **inherits the publication floor** (INV-8).

This pattern is a candidate for the studio playbook (`../public-data-lab/playbooks/`), alongside the ingestion-engine promotion already flagged (methodology §11; migration §3.5). **But it also needs a canonical home in the Data Model** — see §5.5.

### 5.4 Does the current architecture support cross-dataset analysis? — **verdict**

**Yes, at the data layer — decisively.** Two independent government datasets were integrated into one trustworthy analytical result with full provenance, honest uncertainty combination, preserved Dataset Versions, and byte-level reproducibility, **without changing the canonical model or the engine**. The B01/B02 design — Observation as the atom, provenance and class as attributes of the fact, immutable content-addressed versions — is exactly what made integration a *composition* rather than a *rewrite*. The invariants (M3 weakest-class, M4 mint-not-mutate, M5 two clocks, M7 no silent reallocation) all held across the join.

**With one honest caveat at the model layer:** the *artifact* this produced has no canonical **name**. See §5.5.

### 5.5 Required Studio change proposal

The one gap: `data-model.md` names `Dataset` (derived from external **Sources**), `Indicator Series` (single-Indicator, value-free), and `View` (Presentation-plane, reader-facing) — but **no Evidence-plane entity for a within-observatory derivation whose inputs are other Datasets' Dataset Versions**. That is precisely what this integration is. Per `CLAUDE.md`, this is reported upward, not resolved locally.

→ **`decisions/0004-cross-dataset-integration.md`** proposes the fix (recommended: **generalize `Dataset`** so it may derive from prior Dataset Versions, carrying transitive-provenance / pinned-inputs / weakest-class / two-clock / publication-inheritance / no-edge-Indicator invariants). The integration is built against that proposal **provisionally**, exactly as DR-0003 built ingestion against the *proposed* `data-model.md`. Nothing is silently adopted; nothing is published.

---

## 6. Honest gaps (surfaced, per N4 — a gap is reported as a gap)

1. **Regional, not sub-regional.** The join is at the declared **state** scale. Reservoir→district and district→basin crosswalks are deferred (DR-0003); until they exist, no finer or basin-level join is honest. A basin pairing (Godavari/Krishna) is the obvious next step **once the crosswalk is sourced**.
2. **Rainfall coverage varies** — the regional mean is over reporting districts (0–3 by month; Feb 2011 has none). Carried on every cell, never imputed.
3. **Ujjani flat-line artifact** — one reservoir pinned to its FRL capacity all year inflates the storage *total* but contributes 0 to the *delta*; flagged, never dropped or smoothed. A quality check for this pattern is a candidate for a later ingestion slice (migration §5).
4. **Monitored set ≠ universe** — three reservoirs, not all Maharashtra; the CWC set also grows across editions (DR-0003).
5. **Publication blocked (INV-8)** — inherited from both inputs (DR-0003 unsigned; GODL labels unconfirmed). Build & reconcile only.
6. **Derived, not atomic** — integrated cells are composed regional aggregates, not new Observations, and coin no new global Indicator (DM4). Publishing them first-class needs regional Indicators defined centrally.

---

## 7. Reproduce

```bash
# prerequisites — the two Dataset Versions (already present; re-mint from real data if needed)
npm run pipeline:rainfall        # → district-rainfall/v1-f64b25f21278
npm run pipeline:reservoir       # → reservoir-storage/v1-c67135dcdeaf

npm run integrate                # build → determinism gate → mint → demonstrate (ix1-3bcaf6179a93)
npm run integrate:query          # re-run just the demonstration query on the minted view
npm run typecheck                # clean
npm run verify:rainfall          # zero regression — still v1-f64b25f21278
npm run verify:reservoir         # zero regression — still v1-c67135dcdeaf
```

## 8. Where each canon rule is enforced (audit map)

| Canon rule | Enforced at |
|---|---|
| **M1** Observation is the atom | inputs are Observations; integration composes, never sub-divides |
| **M3 / D4** provenance & class carried forward, non-strippable; weakest-class | `build.ts` composed provenance + `weakestClass`; `mint.ts` VP asserts combined ≥ weakest |
| **M4 / P9** change mints, never mutates | `mint.ts` content-addressed immutable integration version |
| **M5** two clocks | build carries no wall-clock; vintage on the manifest; inputs keep theirs |
| **M6** no cross-*observatory* fact links | N/A within one observatory; spirit honored — join only on shared canonical dims (DR-0004 §1) |
| **M7 / INV-6** no silent spatial lie | reservoir→district join refused (deferred, DR-0003); join is temporal + declared region |
| **N4** a gap is a gap | rainfall coverage + Feb gap carried; Ujjani flat-line flagged, never smoothed |
| **P8** no false equivalence | monitored set ≠ universe stated; two series never fused into one unit |
| **T5 / INV-7** deterministic, re-runnable | `run.ts` determinism gate; `mint.ts` Parquet round-trip; same `ix1-…` id across runs |
| **T8** every choice dated & versioned | manifest stamps integration/methodology/canon/data-model/stack versions + pinned inputs |
| **INV-8** license/publication gate | integration `is_publishable=false`, inherited from both inputs |

---

---

## 9. Addendum (B04) — engine / domain separation of the integration pipeline

*Recorded 2026-07-08, at the Product Director's direction. A behaviour-preserving refactor; no canon change, no new artifact, nothing published.*

B03 shipped the integration as a single module that fused two concerns: the **reusable orchestration** (pin immutable inputs → compose → validate → content-address → write) and the **Water Security Atlas domain logic** (the Availability View — the rainfall × reservoir join, water-year semantics, the declared state-scale region, the citation text, the notes and gaps). The Director directed that these be separated so the pipeline is **reusable infrastructure** and the observatory **owns its domain logic** — exactly the separation the *ingestion* engine already embodies via `DatasetSpec` (`lib/spec.ts`: a domain-agnostic engine in `lib/`/`stages/`, one domain plug-in per dataset in `datasets/<name>/spec.ts`).

**What changed (structure only):**

- **New reusable contract** — `integration/spec.ts` defines `IntegrationSpec` (mirroring `DatasetSpec`): which Dataset Versions to pin, how to `compose()` them, the cell/provenance column schemas, the `cellClasses()` accessor the weakest-class gate needs, an optional `vpExtra()`, the reproducibility round-trip, the manifest narrative, and the data dictionary.
- **The engine** — `integration/build.ts` is now the domain-agnostic orchestrator: **load** (pin each input's latest immutable version, open DuckDB views) → **integrate** (`spec.compose`) → **validate** (1:1 cell↔provenance, weakest-class M3 via `spec.cellClasses`, `spec.vpExtra`, INV-7 round-trip) → **generate** (content-address) → **write** (Parquet + manifest + dictionary). It names no domain concept and folds in the former `mint.ts`.
- **The domain** — all WSA specifics moved to `observatory/availability-view.ts`, which implements `IntegrationSpec` and exports `availabilityView`. `integration/run.ts` is now thin: resolve the spec, drive the engine, demonstrate.
- **Removed:** `integration/mint.ts` and `integration/types.ts` (their generic parts → `spec.ts`/`build.ts`; their domain parts → `observatory/availability-view.ts`).

**Zero regression, proven:** the refactored engine mints the **identical** content-addressed id `ix1-3bcaf6179a93` (byte-for-byte — the fingerprint is a pure function of the composed cells/provenance/inputs, which are unchanged); `verify:rainfall`/`verify:reservoir` still mint `v1-f64b25f21278`/`v1-c67135dcdeaf`; and the B04 District Snapshots (which read the integration artifact) are unaffected.

**Discipline note (recorded honestly):** there is still only **one** integration, so this `IntegrationSpec` is a single-sample abstraction. Per the same "wait for the second sample" rule DR-0004 §2 applied to this very engine, the contract is deliberately kept minimal — only the seams the engine genuinely needs to run an integration it knows nothing about — and a second, structurally different integration is what would justify widening it. Whether the `integration/` engine (now clean of domain) is promoted to the shared studio playbook (`../public-data-lab/playbooks/`) remains the Director's Compound-step call, flagged in §5.3 — **not taken here.**

---

*End of B03 (with B04 addendum). The observatory now integrates two authoritative government datasets into one trustworthy analytical system — provenance intact, uncertainty honest, versions preserved, fully reproducible — with the single model gap it revealed reported upward as DR-0004, not patched over locally; and its integration pipeline is now reusable infrastructure with the observatory's domain logic cleanly its own.*

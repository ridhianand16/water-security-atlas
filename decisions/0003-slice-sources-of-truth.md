# DR-0003 — Declared sources of truth for the Availability (surface-water) vertical slice

- **Status:** **Proposed** — drafted by the Data Librarian (M1 session); awaiting Product Director decision and signature. Not in force and freezes nothing until signed (N2, N6). On signature it satisfies the source-of-truth portion of the Phase 2 (Ground) gate **for the first vertical slice only** and authorizes Reconcile (Phase 3) to build that slice's pipeline against these sources.
- **Date:** 2026-07-04
- **Decider:** Product Director (pending). Per `roles.md` decision table: *Declared source of truth per dataset → Product Director → Librarian recommends via Decision Record.*
- **Phase:** 2 — Ground (M1: close Ground for the first vertical slice)
- **Type:** One-way door — declared source of truth per dataset. Recommended by the Data Librarian; decided and signed by the Director.
- **Depends on:** DR-0001 (Commission), DR-0002 (product question); `docs/source-register.md` (draft) §13b (Availability-slice license pass).
- **Canon note:** Written against the studio canon consolidated in `../public-data-lab/studio/` on 2026-07-04. `data-model.md` is itself a *proposed, unratified* canon document; this DR applies its concepts (source-of-truth fixed per Dataset Version; provenance resolves to the primary Source; invariant M7 — value-reallocating crosswalks reclass measured → estimated) provisionally, and is subordinate to that canon once ratified.

## Context

M1 scopes the close of Ground to one vertical slice — **Availability via surface water** (Director routing, 2026-07-04) — to prove the observatory's provenance, uncertainty, vintage, and pipeline machinery on measured/estimated, license-clean data before the harder dimensions. Reconcile may not derive a published figure until a source of truth is declared for each dataset it reconciles (`data-model.md`, *Dataset Version*: "the declared source of truth for the Dataset is fixed per version"; provenance policy §5; N6). The Source Register identifies the slice's sources and, in §13b, license-confirms them; this DR recommends their sources of truth so the Director can decide the one-way door with the evidence in hand.

The slice has two datasets:

1. **Rainfall** — the Availability *input* term.
2. **Major-reservoir surface-water storage** — an Availability *state / stock* term.

## Decision (recommended — for the Director to accept, revise, or reject)

**1. Rainfall — declared source of truth: India Meteorological Department (IMD).**

- **Measured/gridded foundation:** WSA-S-04 (IMD 0.25° long-period daily gridded rainfall; Pai et al., 2014). Custodian of record: IMD Pune (CMPG).
- **Operational district/subdivision companion:** WSA-S-05 (IMD district & meteorological-subdivision rainfall and departure-from-normal). Custodian of record: IMD.
- **Acquisition path:** prefer the data.gov.in GODL-India mirror where its vintage/resolution matches the primary; cite IMD as origin and Pai et al. (2014) for the gridded product (applies DR-draft-B; §13b).
- **Class the reader will see:** rainfall at the district spine is produced by area-weighting a gridded/point measurement onto district boundaries; by invariant **M7** this reallocation reclasses the figure **measured → estimated**. District rainfall publishes as *estimated*, not *measured*.

**2. Major-reservoir surface-water storage — declared source of truth: Central Water Commission (CWC).**

- WSA-S-10 (CWC Reservoir Level & Storage Bulletin / RSMS). Custodian of record: CWC.
- **Acquisition path:** the data.gov.in "Daily data of reservoir level of CWC" resource (GODL) and/or RSMS; cite CWC's bulletin as origin (§13b).
- **Comparability caveat carried into Reconcile:** the monitored-reservoir set has grown across editions (reported counts 150 → 155 → 161 → 166), so national aggregates are **not strictly comparable across long spans** — the break is recorded and shown, never smoothed (Principle 8; Register WSA-S-10). Reservoir-to-district assignment is a spatial-join trap deferred to GIS/Reconcile; where reservoir storage is reallocated to a district, M7 again applies (measured → estimated).

**Provenance terminates at the primary, never the aggregator.** India-WRIS (WSA-S-21) and data.gov.in (WSA-S-22) are recorded as *access routes*; every provenance walk resolves to IMD or CWC (provenance policy §5.1; `data-model.md`, *Provenance* / *Citation*).

## Alternatives considered

- **India-WRIS as the source of truth** (rainfall and/or reservoirs). **Rejected as terminus:** WRIS is an official *aggregator*; provenance must resolve to the originating agency. WRIS remains registered as an access mechanism.
- **Primary IMD Pune portal as the acquisition path.** **Dispreferred:** the CMPG portal is citation-gated with a no-guarantee disclaimer and no explicit open-reuse grant (§13b); the GODL mirror is the license-clean acquisition path. Primary is cited as origin regardless.
- **Deferring any source-of-truth declaration until every dimension is assessed.** **Rejected:** it would block Reconcile on the slice indefinitely; the vertical-slice discipline declares only what the slice needs and defers the rest.

## Consequences accepted (on signature)

- Reconcile (M2) may build the slice's deterministic pipeline against IMD (rainfall) and CWC (reservoirs) as declared sources of truth, fixed per Dataset Version.
- **Publication of any derived figure remains blocked** until (a) the per-resource GODL license label is confirmed on the portal for the datasets used (§6.4, §11A), and (b) the memory-snapshot obligation (DR-draft-C) is in place for these overwrite-prone / live-updating series (CWC weekly; IMD monitoring).
- District rainfall and any reservoir-to-district figure publish as **estimated** (M7), with the crosswalk method and error stated in the Methodology.
- The changing reservoir set is surfaced as a discontinuity, not smoothed.

## What this does not decide

- **The analytical spine** (District vs. groundwater assessment unit) — a GIS + Director one-way door still required to finish closing Ground for the slice (Register §11E; IA OWD-4). This DR assumes district as the reader's unit (Charter §4) but does not freeze the analytical spine.
- **The uncertainty taxonomy** — frozen at four classes (measured/estimated/modeled/projected) in `data-model.md`; applied, not decided, here (Reconcile/Director).
- **The verification-status gap** — recorded as an observatory-local known gap (Register §11K) for Reconcile; not decided here.
- **Sources of truth for any other dimension** — deferred to their slices.
- **Indicator definitions, derivations, and design** — Reconcile / Design.

## Signature block

- **Product Director:** ☐ Accept · ☐ Accept with revisions · ☐ Reject. *(Unsigned. Drafted by the Data Librarian M1 session, 2026-07-04; in force only on the Director's signature — N2.)*

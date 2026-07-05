# Source cadence notes (Data Librarian, living)

Dated findings about source freshness, cadence, and deprecation — the raw material for
Steward-phase "still true?" audits and future source-of-truth decisions. Append-only.

---

## 2026-07-05 · IMD district rainfall (WSA-S-04 family) — combined data.gov.in resource is frozen · **PARKED**

**Finding.** The district resource this pipeline currently uses — data.gov.in `a6007b2f-eed3-4a68-a321-d2d563d52bb2` ("Rainfall", `agency_name = IMD GRID MODEL`) — **stops at 2023-12-02, India-wide** and is effectively a **frozen historical snapshot**, not a live series. It is **not** a temporary publication lag and **not** a product discontinuation — it is a resource-structure change.

**Evidence (this session).**
- `a6007b2f` returns 0 rows for 2024 across Maharashtra, Kerala, Tamil Nadu, Punjab (India-wide halt); max date 2023-12-02. **Confirmed** via API.
- Publisher is **NWIC / Ministry of Jal Shakti** (the India-WRIS family, WSA-S-21) re-publishing IMD GRID MODEL data — an *aggregator*, not IMD directly. **Confirmed** (API metadata).
- Same-publisher sibling `da428447` (sub-basin) is live: `updated_date` 2025-12-31, data to 2025-02-28 — but has **no district column**. **Confirmed** via API.
- Per-month district resources exist (e.g. "…IMD GRID MODEL…during January 2024", slug `-725`); NWIC's National Water Data Portal (`nwdp.nwic.in/dataset/daily-rainfall`) lists IMD district rainfall "1901 to till date". **Confirmed** the resources exist; their live-API accessibility **not verified**.
- Authoritative gridded source (IMD 0.25°, imdpune CMPG, WSA-S-04) covers 1901–2024, current. **Confirmed** (IMD portal).

**Decision (Director, 2026-07-05): PARKED.** Do not migrate the district source now. Keep `a6007b2f` (2005–2023) as the **working historical baseline**; revisit whether to derive the ongoing district series from the gridded product **once there is a working end-to-end observatory** to judge the added engineering complexity against. This note preserves the evidence so the decision is not re-investigated from scratch.

**When revisited, the recommended options (Librarian, unranked pending the product):**
1. Re-derive district rainfall from the authoritative grid (WSA-S-04) in-pipeline — provenance terminates directly at IMD, current, but needs the **spine Decision Record** (district geometry) + NetCDF tooling.
2. Adopt the NWIC live district product / monthly data.gov.in resources as a separate dataset — current, but the *aggregator route* (WSA-S-21/22), fragile to stitch, access unverified.
3. Keep `a6007b2f` as a closed baseline only.
> Comparability caveat (Principle 8 / M6): the historical baseline and any self-derived grid series use different areal-averaging methods → a method break to be **shown, not smoothed**.

**Governance.** A source-of-truth change is a Director Decision Record (N6); this note is a Librarian finding, not a decision to migrate. Converges with the already-open analytical-spine decision.

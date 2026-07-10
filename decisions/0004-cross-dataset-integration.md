# DR-0004 — Cross-dataset integration: the missing Evidence-plane entity (a Studio change proposal)

- **Status:** **Proposed** — a **Studio change proposal**, drafted by the Lead Data Systems Engineer (B03 session), for the Product Director to route to the Studio. Not in force and freezes nothing until signed (N2, N6). The first cross-dataset integration (`rainfall × reservoir`) is built and runs against the concept **provisionally**, exactly as DR-0003 built the ingestion slice against the *proposed* `data-model.md` provisionally — clearly labelled, nothing published.
- **Date:** 2026-07-05
- **Decider:** Product Director (pending) → Studio, if the change touches canon. Per `roles.md`: a new canonical entity / model invariant is a one-way door recorded as a Decision Record and decided at canon level (`data-model.md` DM1).
- **Phase:** 5 — Build (first cross-dataset capability), reporting a canon gap upward rather than resolving it locally.
- **Type:** One-way door — a proposed extension of the canonical Data Model. **Recorded as a recommendation; not silently adopted** (`philosophy.md` "AI-first"/judgment-stays-human; `CLAUDE.md` collaboration rule; workflow N8/O3).
- **Depends on:** DR-0001, DR-0002, DR-0003; `../public-data-lab/studio/data-model.md` (proposed canon); the two minted Dataset Versions `district-rainfall/v1-f64b25f21278` and `reservoir-storage/v1-c67135dcdeaf`.
- **Canon note:** Written against the studio canon consolidated in `../public-data-lab/studio/` on 2026-07-04. Applies `data-model.md` concepts (Observation, Dataset Version, Provenance, invariants M3/M4/M5/M6/M7) provisionally and is subordinate to that canon once ratified.

---

## 1. Context — what B03 tried to do, and the wall it hit

B03's objective was the observatory's first **honest cross-dataset integration**: prove that two independent government datasets — IMD district rainfall (*estimated*) and CWC reservoir storage (*measured*) — can be integrated while preserving provenance, uncertainty, Dataset Versions, and reproducibility.

The integration was built and runs (`npm run integrate`). It answers a question **neither dataset answers alone** — *did water year 2010's monsoon rainfall translate into reservoir-storage recovery across Maharashtra's monitored reservoirs, and how did it deplete through the dry season?* — from real data, with full provenance and the weakest-class rule applied. See `docs/integration-strategy.md`.

Building it surfaced **one genuine gap in the canonical Data Model**. The model cleanly names three things near this need, and **none of them is what a cross-dataset integration is**:

- **Dataset** — *"the processed, reconciled, honest output of an observatory's evidence work … **derived from Sources**."* A Dataset derives from external **Sources**, not from other Datasets.
- **Indicator Series** — *"the ordered sequence of Observations of **one Indicator** for one Place across Time … never stores values of its own."* Single-Indicator, single-Place, and value-free — not a two-Indicator regional aggregate.
- **View** — *the atomic unit of **reader-facing presentation**.* A Presentation-plane object; but this integration is an **Evidence-plane** derivation (analytical, not display), and B03's brief explicitly forbids building any reader-facing surface.

So the artifact B03 produced — **an Evidence-plane body of derived data whose "sources" are other Datasets' immutable Dataset Versions within the same Observatory** — has **no canonical name**. Per the brief and `CLAUDE.md`, the honest move is to **stop and propose the Studio change**, not invent an observatory-only entity. This DR is that proposal.

### Why this is *not* an M6 violation

`M6` forbids one Observatory's fact from **referencing another Observatory's fact**; comparison across observatories must flow through shared *definitions*. That rule is about **cross-observatory** links. Here both Datasets belong to **one** Observatory (the Water Security Atlas), so M6's letter does not apply. Its **spirit** — never fabricate a shared identity to force a comparison — is honored: the integration refuses the reservoir→district spatial join (deferred, DR-0003) and joins only on genuinely shared canonical dimensions (Time Period + a declared region). The gap is not "can we join?" but "what is the *thing* a within-observatory cross-dataset derivation **is**?"

---

## 2. Decision (recommended — for the Director / Studio to accept, revise, or reject)

**Adopt a canonical Evidence-plane concept for within-observatory cross-dataset derivation.** Two framings; the recommendation is **Option A** (minimal).

### Option A — *Generalize `Dataset`'s provenance* (recommended)

Extend the `Dataset` definition so that a Dataset may be **derived from external Sources OR from prior immutable Dataset Versions of the same Observatory** (or a mix). Everything else about a Dataset is unchanged: it is produced under a Methodology, realized as immutable Dataset Versions, composed of Observations, ships a data dictionary. The extension is one clause in *Identity/Relationships* plus these carried invariants:

- **P-1 Transitive provenance.** An Observation derived from other Datasets carries a Provenance that resolves — transitively — to the **originating Observations, their Dataset Versions, and ultimately their external Sources**. "Data we cannot cite we do not use" holds through the extra hop. *(Implemented: each integrated cell's Provenance lists the exact contributing `observation_id`s and pinned `dataset_version_id` + `content_fingerprint` on both sides.)*
- **P-2 Pinned immutable inputs.** A derived Dataset Version pins each input Dataset Version by **id and content fingerprint**, so the derivation is reproducible by hash (M4/M5, INV-7). *(Implemented: the integration id is a pure function of the two pinned fingerprints + the cells; a re-run mints the same `ix1-…` id.)*
- **P-3 Weakest-class combination (M3).** A derived figure combining classes takes the **weakest**; a lossy reallocation degrades further (M7). *(Implemented: any month reading both sides is `estimated`, bounded by rainfall; verified mechanically before minting.)*
- **P-4 Two clocks preserved (M5).** The derived Version has its own vintage; each input keeps its own. *(Implemented: build carries no wall-clock; vintage lives on the integration manifest.)*
- **P-5 Publication inherits the floor.** A derived figure is publishable only if **every** input is (INV-8). *(Implemented: the integration is `is_publishable=false`, inheriting both blocks.)*
- **P-6 No new global measure at the edge (DM4).** A derived **regional aggregate** does not silently coin a global Indicator; publishing regional figures as first-class requires **regional Indicators defined at the centre first**. *(Implemented: integrated cells are labelled derived composed figures, not new Observations of a new Indicator.)*

### Option B — *A new canonical entity `Integration` (or `Derived Dataset`)*

Name a distinct Evidence-plane entity in `data-model.md`'s standard shape (Scope/status, Purpose, Identity, Lifecycle, Ownership, Relationships, Constraints, Examples), carrying P-1…P-6. **Dispreferred** for now: it duplicates most of `Dataset`'s machinery (immutability, versioning, provenance, dictionary) and adds a second concept where a one-clause generalization suffices (T6 — no speculative abstraction). Promote to Option B only if a second, structurally different integration proves the generalization insufficient — the same "wait for the second sample" discipline that B02 used on the ingestion engine.

**Ownership.** The derived Dataset is the Data Engineer's, exactly as a Source-derived Dataset is; the Director is accountable. No new role (mirrors `data-model.md` "this model implies no new role").

---

## 3. Alternatives considered

- **Force-fit the integration into `View`.** Rejected: `View` is Presentation-plane and reader-facing; this is an Evidence-plane analytical derivation, and B03 forbids reader surfaces. Calling it a View would mislabel the plane and smuggle presentation semantics into evidence.
- **Force-fit into `Indicator Series`.** Rejected: a Series is single-Indicator and stores no values of its own; a two-Indicator regional aggregate with derived deltas is neither.
- **Build an observatory-only "integration" concept and say nothing.** Rejected explicitly by `CLAUDE.md` ("propose the Studio change instead of creating an observatory-specific solution"; "record improvements as recommendations rather than silently changing the process") and by DM1.
- **Do the reservoir→district spatial join to get a richer join.** Rejected: that crosswalk is deferred (DR-0003) and would fire M7; doing it now would be a silent spatial lie (INV-6). The integration stays at the honest declared-region scale.

---

## 4. Consequences accepted (on signature)

- The observatory may treat cross-dataset integrations as **first-class derived Datasets** with transitive provenance, minted immutably and versioned like any Dataset Version.
- **Publication stays blocked** for this integration until *both* inputs clear INV-8 (DR-0003 signature + per-resource GODL confirmation) — the derived figure can never be publishable while an input is not.
- Regional aggregates remain **derived composed figures**, not publishable first-class Indicators, until regional Indicators are defined centrally (DM4) — a separate, later one-way door.
- The **cross-dataset composition pattern** (pin inputs by fingerprint → compose Observations with transitive provenance → weakest-class combine → content-address the derived Version) is domain-neutral and is a **candidate for the studio playbook** (`../public-data-lab/playbooks/`, still empty), alongside the ingestion-engine promotion already flagged (methodology §11; migration §3.5). Flagged for the Director to promote, **not promoted here**.

## 5. What this does not decide

- **The reservoir→district / district→basin crosswalks** — GIS deliverables (DR-0003; still deferred). Until they exist, no sub-state or basin-level join is honest; the integration stays at the declared-region (state) scale.
- **Regional Indicator definitions** — a central (DM4) act, not taken here.
- **Whether `data-model.md` itself is ratified** — it remains proposed; this DR is subordinate to it once ratified.
- **The analytical spine, the GODL license, DR-0003 signature** — unchanged by this session; still open.

## 6. Signature block

- **Product Director:** ☐ Accept (Option A) · ☐ Accept (Option B) · ☐ Accept with revisions · ☐ Reject. *(Unsigned. Drafted by the Lead Data Systems Engineer, B03 session, 2026-07-05; in force only on the Director's signature — N2. If accepted, the Studio edits `data-model.md` and bumps its version; observatories record the new data-model version on their next build — `technology.md` T8.)*

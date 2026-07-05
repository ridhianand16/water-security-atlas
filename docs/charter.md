# Water Security Atlas — Charter

**Artifact:** `docs/charter.md`
**Position in the lifecycle:** Phase 1 (Frame). The Charter derives from and is subordinate to `docs/mandate.md` (Phase 0), and is the frozen foundation on which every later phase stands (`workflow.md`). It supersedes the exploratory `docs/problem-space.md` as project policy; precedence runs studio canon → Mandate → this Charter → later artifacts.
**Drafted by:** Frame session (Head of Product, working through the Lead / Product Director seat), for the Product Director.
**Date:** 4 July 2026
**Canon:** Written against `studio/philosophy.md`, `studio/workflow.md`, `studio/roles.md` as present in this repository on this date.

> **Status:** **Frozen.** The Product Director commissioned the observatory (DR-0001) and decided the product question (DR-0002) on 2026-07-04. This Charter is the frozen foundation for Frame; changing it requires a formal re-open plus a Decision Record (Operating Principle 2).
> **What changed:** Product question decided — Option A adopted as the anchoring question; Option B elevated to a core per-place question (DR-0002). Audience order confirmed as the constitution's fixed order. Header reconciled to name the Mandate as parent. Frozen.
> **Open questions:** §10 (intentionally left unfrozen — notably the reach mechanism).
> **Decisions recorded:** DR-0001 (Commission), DR-0002 (product question).

**What a Charter is, and what keeps it short.** This document freezes only the small number of decisions that are expensive to reverse and that everything downstream depends on (Operating Principle 2). Everything else — how the product looks, what pages exist, which datasets in what order, how anything is built — is deliberately absent and belongs to later phases. Per this session's constraint, nothing here discusses UI, implementation, dashboards, or architecture. Where the research justifies a decision, it is derived and stated; where multiple options genuinely remain, they are presented with trade-offs rather than resolved by fiat.

---

## 1. Mission

**To make India's water security legible, checkable, and rememberable** — turning the country's fragmented, un-checkable, and self-overwriting public water record into understanding a person can carry, act on, and trust.

The mission names the three failures the research found to be the real problem (`problem-space.md`, Exec. summary: India's water data *"cannot be read as a system, cannot be checked, and cannot be remembered"*), and commits the observatory to their inverse:

- **Legible** — readable as a *system*, across the institutional silos that today fragment it, because water security is a systems property (§9).
- **Checkable** — every figure traceable to its source, with its uncertainty and verification status visible, so the observatory never lends its credibility to numbers that have not earned it.
- **Rememberable** — history preserved and versioned, so trends survive the official record's habit of overwriting itself.

The mission is durable: it will still describe this observatory in five years, whatever data or features come and go.

---

## 2. The one-sentence product question

**Decided by the Product Director on 2026-07-04 (DR-0002). Frozen.** Per Principle 1, the observatory exists to answer one real question a real person has. Research surfaced three viable candidates (`problem-space.md` §9 Q4); the Director adopted Option A as the anchor and elevated Option B to a core question.

### The anchoring question — the constitutional anchor (frozen)

> **"Is my district's water secure — is there enough, is it safe, does it reach people reliably — and how would we know?"**

*Wording is refinable by the Science Editor to be maximally recognizable to a non-expert reader; the substance is what is frozen.*

**Why this anchor, derived from the research:**
- **Place-anchored** ("my district") — a question a citizen recognizes as their own and arrives already asking, satisfying the audience order (curious citizen first).
- **Systems-broad, not scarcity-narrow** (spans availability, access, quality, reliability) — honors the finding that water security is a systems property and refuses the scarcity-only framing the research warns against (§2.1).
- **Checkability is in the question** ("how would we know") — makes provenance, uncertainty, and honesty first-class *purpose*, and makes *"we cannot yet know this trustworthily"* a valid, publishable answer (§8.4 of the research). This is the studio's comparative advantage written into the product's reason for being, and the direct armor against the gravest identified risk — laundering unverifiable numbers (§8.1).
- **Most layerable** — a place's service picture and its national/trend context are both reachable *from* a place-anchored question; the reverse is not. Best supports "simple surface, rigorous depths."

### The core questions the observatory answers for each place

The anchor decomposes into a small set of standing questions the observatory commits to answering for each place (at the district level), spanning the five dimensions (§9). By the Director's explicit direction, the second is elevated from a candidate anchor to a first-class **core question**:

- **Availability** — is there enough water, now and over time?
- **Access & reliability — CORE (elevated, formerly candidate "B"):** *"Is the water actually reaching people safely and reliably?"* — held honestly against coverage claims, because this is where public trust is decided and where the risk of laundering self-reported figures is sharpest.
- **Quality** — is the water safe?
- **Resilience & governance** — can the place's water system absorb shocks and correct itself?

Every answer carries the anchor's *"how would we know"* — its provenance, uncertainty class, and verification status.

**The honest cost accepted:** at district granularity this question leans on some of India's weakest data (unmetered extraction, contested tap-functionality). That is workable only because the "how would we know" clause is taken seriously — some sub-answers will resolve to an honest "not known at trustworthy quality," which Decision Principle 9 accepts as legitimate output.

### Alternatives and how they were resolved (DR-0002)

| Option | Framing | Resolution |
|---|---|---|
| **A** | *"Is my district's water secure… and how would we know?"* | **Adopted as the anchoring question.** Citizen-first; systems-broad; contains the others as depth. |
| **B** | *"Is the water reaching people actually safe and reliable — and how would we know?"* | **Adopted as an elevated core question** (not the anchor). Where trust is decided; sharpest laundering exposure, so verification status is non-negotiable there. |
| **C** | *"Is India's water getting better or worse — and how would we know?"* | **Not adopted** as anchor or core question. Its trend concern is partly served by the temporal scope (§4); any national synthesis remains bound by Decision Principle 8 (no scoring). |

All share the *"and how would we know"* clause, because checkability is not optional in any of them.

---

## 3. Primary audience (ordered)

The order below is the constitution's fixed priority (`philosophy.md`, *Who we serve, and who we serve first*), specialized to this domain. It is a one-way door and proposed for freeze.

0. **The truth — before every reader.** We disappoint all audiences before we mislead any. Not a reader, but the first commitment.
1. **The engaged citizen who wants to understand a place's water.** Least context, least patience, most to gain. *Domain note:* the most-affected (rural households, farmers) are often reachable only through local intermediaries — district journalists, field workers, educators, local officials — who are therefore served as first-order readers precisely because they carry understanding to the affected. Design for this reader's first minute.
2. **The domain expert** — served through *depth on demand*, never at the surface. Their trust is earned by the rigor they find when they dig.

**We do not serve ourselves** — not cleverness, not aesthetic vanity, not engagement metrics.

**Deferred sub-decision (see §10):** *whether "the engaged citizen" is served directly (anglophone web) or primarily through intermediaries, and whether multilingual reach is in scope.* This is genuinely open and does not need freezing to begin Ground; it is flagged, not decided here.

---

## 4. Scope (what is in)

Frozen boundaries of what this observatory is about:

- **Subject:** water *security* as a systems property, defined by the five dimensions in §9 — availability, access, quality, reliability, and resilience & governance — **and the connections between them**, where the system's behavior is actually determined.
- **Geography:** India, at sub-national resolution. The reader's unit of identification is the **district**; the canonical analytical geography and its crosswalks are a Ground/GIS decision (§10), not fixed here.
- **Time:** both current state and change over time; the observatory **preserves and versions** the data it publishes so that history is reconstructable (Principle 9).
- **Epistemic content:** the **verification status and uncertainty of every figure are themselves first-class content.** What is measured vs. estimated vs. modeled vs. self-reported, and what cannot yet be known trustworthily, is part of what the observatory publishes — not a caveat buried beneath it.
- **Stance:** an **independent** observatory. It works from published sources and states what is true with provenance; its independence from the institutions it describes is part of its scope.

---

## 5. Explicit out-of-scope

Written down so "wouldn't it be useful if…" has somewhere to be refused (Operating Principle 2):

- **Not a composite index, single water-security score, or ranking.** The research is explicit that the composite-index form *"obscured more than it revealed and invited gaming"* (§3.7); synthesis here does **not** mean scoring.
- **Not primary data collection or new measurement.** The observatory does not meter wells, run household surveys, or generate original readings; it works from the existing public record.
- **Not an operational or early-warning service.** It is an observatory for understanding, not a real-time alerting, forecasting, or decision-automation console. It may *report* others' forecasts with provenance; it does not *issue* operational warnings.
- **Not a policy-advocacy platform.** It takes editorial positions about what is true and what matters (Principle 6), but it does not campaign for specific policies or prescribe interventions.
- **Not a global product.** India only. Other geographies are studio-level future observatories, not scope creep of this one.
- **Not a re-skin of government portals.** Mirroring official dashboards better is explicitly out (see §6).

---

## 6. Non-goals

Things we are deliberately *not* optimizing for, even where adjacent and tempting:

- **Not completeness.** Clarity at the surface beats showing everything; editorial selection is the thoroughness (constitution, *Completeness vs. clarity*).
- **Not indicator or feature count.** More metrics is not more understanding.
- **Not engagement or time-on-site.** We measure whether people *understood*, not whether they *stayed* (constitution refuses engagement traps).
- **Not neutrality-as-blandness.** We are transparently subjective — a point of view with the evidence shown — not falsely neutral.
- **Not serving the expert at the surface.** Depth is on demand; the surface belongs to the newcomer.
- **Not replacing government or research institutions.** We make their record legible and checkable; we do not claim to supplant it.

---

## 7. Success criteria

Two tiers: the durable bar every release must clear, and the project-specific difference this observatory must make.

**The durable bar (the constitution's seven conditions, `philosophy.md` *What "done" means*):** a first-time reader understands the central point in the first minute; every figure traces to source in one action with its vintage visible; measured/estimated/modeled/projected/self-reported are unmistakably distinguished; a domain expert finds rigor at depth; nothing misleads even at a glance; it is beautiful in service of meaning; it survives its next data update.

**The distinctive difference (specific to this observatory):**
- It makes at least one **cross-dimension connection** legible — with defensible provenance — that no existing public product shows (the systems value; §6.6 of the research).
- **Every self-reported figure carries visible verification status.** The observatory never re-presents an interested party's number as fact (the anti-laundering commitment; §8.1).
- **A trend the official record overwrote can be reconstructed** from what the observatory preserved (the memory commitment; §7C).
- **An honest "we don't know yet"** is delivered where the data cannot support a trustworthy answer — and counts as success, not failure.

**Theory of change, stated as a hypothesis to test rather than assumed (`problem-space.md` §8.7):** that legible, checkable water information changes an identifiable reader's understanding of an identifiable decision. Success is measured by *understanding*, not visits.
- **Year 1:** the observatory answers the anchoring question for a first set of places at honest confidence, and is *stewardable* — a stranger could keep it correct from the artifacts alone.
- **Year 5:** it is the record others check against, and it is still true — it survived its updates without quietly going wrong.

---

## 8. Decision principles

How later phases break ties, in priority order. Cite by number.

1. **Truth before every reader.** When accuracy and appeal conflict, accuracy wins.
2. **The newcomer at the surface; the expert in the depths.** Never invert this.
3. **Provenance and uncertainty are non-negotiable, per figure.** A number we cannot trace or classify is a number we do not publish.
4. **Never launder an estimate into a fact.** Verification status is a first-class property of every figure; a self-reported number is labelled as one.
5. **Live on the seams.** When choosing what to build, prefer the cross-silo connection no one else shows over the twelfth version of a single-silo metric.
6. **Memory is a duty.** We do not overwrite our own history; we version it.
7. **Do no harm.** Geographic and framing choices pass a harm check before publication; no stigmatizing "worst place" framing that a harm review would refuse.
8. **Synthesis without scoring.** We may say how India's water is doing; we do not collapse it into a single rank.
9. **A null result is a legitimate product.** "This cannot currently be known trustworthily" is publishable, and sometimes the most valuable thing we can say.
10. **When in doubt, the constitution decides:** *does this help a real person understand something true that matters to them — and could they check us if they doubted us?*

---

## 9. Canonical terminology

The seed of `naming.md` — one term, one meaning, across every phase and (eventually) every observatory (Principle 8). The Science Editor ratifies and extends this; the uncertainty taxonomy is finalized (frozen) in Reconcile.

- **Water security** — the capacity of a population to safeguard sustainable access to adequate quantities of acceptable-quality water for livelihoods, well-being, and development, with acceptable risk from water-related disasters (UN-Water, 2013). Resolved into five dimensions:
  - **Availability** — how much water exists, where, and when.
  - **Access** — whether water reaches people.
  - **Quality** — whether the water is safe.
  - **Reliability** — whether access persists over time.
  - **Resilience & governance** — whether the system absorbs shocks and corrects itself.
- **Uncertainty class** — the honest nature of a figure: **measured / estimated / modeled / projected / self-reported.** (Provisional list; the exact taxonomy is frozen in Reconcile, Principle 4.)
- **Verification status** — independent standing of a figure: **corroborated / self-reported / contested.** Distinct from uncertainty class.
- **Vintage** — the time a figure refers to. Distinguishes the **as-of date** (the period the data describes) from the **published date** (when it was released).
- **Calendars** — figures declare their calendar: **water year** (June–May), **monsoon season**, or **fiscal year**. They are never silently mixed.
- **Observatory** — a maintained, provenance-first product that converts data into public understanding; explicitly *not* a "dashboard" (a control panel that offloads the analytical work onto the reader).

---

## 10. Open questions intentionally left unfrozen

These are real and consequential, but do **not** need freezing to proceed to Ground — and freezing them now would be deciding without the evidence Ground/Reconcile will provide. Freezing only what must be frozen is the discipline (Operating Principle 2).

**For the Director, soon (early Decision Records recommended):**
- **The reach mechanism** (§3): direct anglophone web vs. intermediary-led, and whether multilingual reach is in scope. Charter-adjacent; decide before Design.
- **The contradiction policy:** what the observatory does when its honest figures contradict a government dashboard's. The research warns this *"will happen in the first month; deciding after it happens is deciding under fire"* (§9 Q14) — recommend a Decision Record before the first contradiction.

**For Ground / Reconcile (Phases 2–3):**
- The **canonical analytical geography** (district vs. groundwater assessment unit as the spine) and its crosswalk methods and error.
- The **exact uncertainty taxonomy** boundaries (frozen in Reconcile).
- **Which cross-dimension connections are feasible** — each needs its own data-quality feasibility verdict; failures recorded as findings, not buried.
- The **earliest honest baseline year** for trends, given assessment-round and boundary changes.
- The **geographic harm floor** — the finest unit at which claims remain both true and harmless (Director's harm review).

**For the studio:**
- The **theory-of-change test** (§7): the cheapest early evidence that legible information changes an identifiable decision.

---

## 11. What this Charter does *not* decide

To keep the freeze minimal and honest, the Charter deliberately leaves the following to their proper phases: which datasets, under which licenses, in what order (Ground); how figures are derived and classified (Reconcile); what the product argues and how it is read (Design); everything about pages, structure, and implementation (Design/Build). Anything not frozen above is not frozen — and reopening what *is* frozen requires a formal re-open plus a Decision Record (Operating Principle 2).

---

*Frozen 2026-07-04. The next artifact is the Source Register (Phase 2, Ground) — not yet begun; awaiting the Director's prompt.*

---

### Signature block

- **One-sentence question chosen (§2):** **Option A** adopted as the anchoring question; **Option B elevated** to a core per-place question — Product Director, 2026-07-04 (DR-0002).
- **Audience order confirmed (§3):** ☑ the constitution's fixed order (truth → engaged citizen → expert); reach mechanism deferred (§10).
- **Scope edge approved (§4–§6):** ☑
- **Product Director:** decided in session, 2026-07-04. Charter **frozen**. *(A literal countersignature may be added here if desired.)*

# Water Security Atlas — Information Architecture (Pre-Charter Foundation)

**Artifact:** `docs/information-architecture.md`
**Position in the lifecycle:** Information architecture is part of **Phase 4 (Design)** — the "information hierarchy and structure" the Product Designer owns — whose required inputs are the Charter, the Methodology, the Domain Brief, and GIS feasibility notes (`workflow.md`, `roles.md`). **Those inputs do not yet exist** (see §0). This document therefore builds only the *Charter-independent foundation* of the architecture and presents every *Charter-dependent surface* conditionally. It is an input to the eventual Design Brief; it will be absorbed and superseded there.
**Drafted by:** Information Architecture session (Principal Information Architect, working through the Product Designer seat), for the Product Director.
**Date:** 4 July 2026
**Canon:** Written against `studio/philosophy.md`, `studio/workflow.md`, `studio/roles.md` as present in this repository on this date.

> **Status:** **PARKED — EXPLICITLY NON-CANONICAL — Phase 4 (Design) draft.** Produced 2026-07-04 ahead of its phase, before the Mandate and Charter existed. By the Product Director's decision (2026-07-04) this document is **retained in the repository as a parked draft — not promoted, and not to be treated as canonical or as a source of truth for any phase.** It has **not** been reconciled with the now-frozen `docs/mandate.md` and `docs/charter.md` and may conflict with them; where it does, those frozen artifacts govern. It freezes nothing and makes no one-way-door decision. It is to be revisited — and superseded by the Design Brief — only when Design (Phase 4) is properly reached, after Ground and Reconcile.
> **What changed:** Status updated to mark the document parked and non-canonical. Content below is unchanged and predates the frozen Mandate/Charter.
> **Governing artifacts:** `docs/mandate.md` (frozen) and `docs/charter.md` (frozen) take precedence over anything here.
> **Open questions:** Collected in §12 (retained as originally drafted; not maintained).

**A boundary this document holds to itself.** Per the session's own constraint and Principle 6, this defines **WHAT exists** in the atlas — its objects, their relationships, and how a reader moves among them. It does **not** design UI, specify components, choose visual encodings, or discuss implementation. Where a choice depends on the frozen Charter (the one-sentence question, the audience order, the scope edge), it is marked **[CHARTER-DEPENDENT]** and left to the Director. Where a choice is a one-way door, it is marked **[ONE-WAY DOOR]** and flagged in §12, never decided here (N1, N6, N8).

---

## 0. Read this first — the workflow position

The canon makes information architecture a Design-phase activity that stands on a frozen foundation. That foundation is absent:

| Upstream artifact | Phase | Status in this repo | What its absence means for IA |
|---|---|---|---|
| Mandate | 0 | **Missing** | The project is not formally commissioned. |
| Charter | 1 | **Missing** | The one-sentence question, audience order, and scope edge are **not frozen**. `problem-space.md` §9 offers three candidate questions and does not choose. |
| Source Register | 2 | **Missing** | Which datasets exist, under what license/cadence, is not established. |
| Methodology | 3 | **Missing** | The uncertainty class of each figure, and the frozen taxonomy itself, do not yet exist. |
| Domain Brief | supports 1/4 | **Missing** | The field's framing has not been distilled beyond the problem-space. |
| Problem-space study | pre-0 | **Present** (`docs/problem-space.md`) | The one solid input. This IA inherits its findings heavily. |

**Consequence, stated plainly.** A "complete information architecture" cannot honestly be finalized now, because the top of any IA — what the product is *for*, whom it serves *first*, and where its edge is — is precisely what the Charter fixes, and the Charter is a one-way door the Director owns (`roles.md`, *What always stays human*). To draw a single primary navigation now would be to decide the question in a hallway.

**What this document does instead.** It splits the architecture along the freeze line the workflow draws (Operating Principle 2):

- **The Charter-independent foundation** (§§2–8, 11) — object model, relationships, IA principles, geographic and temporal models, expansion rules. These follow from the constitution and the problem-space and hold true whichever candidate question is chosen. This is the durable, reusable core, and it is the real deliverable of this session.
- **The Charter-dependent surfaces** (§§9–10) — primary navigation, default view, dashboard emphasis, audience order, user journeys. These are shown as **forks** keyed to the three candidate questions, so the fork itself becomes decision-support for Frame, while the decision stays with the Director.

If the Director has already settled the question and audience order and wishes to record them, the correct next step is not to extend this document but to **open Frame and freeze a Charter**; this IA then collapses from three forks to one and is promoted into the Design Brief.

---

## 1. What the architecture must be true to

Two sources constrain every choice below. Naming them keeps the IA honest and lets any future session check it.

**From the constitution (`philosophy.md`).** Start with a question, not a dataset (P1). The default view already answers something (P2). Provenance in one action (P3). Uncertainty is information, distinguished visibly (P4). Comparability without false equivalence (P8). Build for the decade — date, version, survive the update (P9). Do no harm with data (P10). The studio is the product — one shared model across observatories (P11).

**From the problem-space (`docs/problem-space.md`).** The problem is not missing data; it is that India's water data *cannot be read as a system, cannot be checked, and cannot be remembered* (Exec summary). Five findings translate directly into architecture and recur throughout this document:

- **F1 — The seams are the product.** Water security is a systems property; the silos "are located precisely on top of the causal structure of the problem" (§6.6). Relationships between things must be first-class objects, not incidental links.
- **F2 — Estimates wear the costume of measurement** (§2.2e). Uncertainty class and verification status must be structural properties of every figure, not footnotes.
- **F3 — The geographies are incommensurable** (§2.2b). Multiple non-nesting geographies must be modelled explicitly, with crosswalks that carry their own error.
- **F4 — The calendars are incommensurable** (§2.2c). Time must distinguish the vintage of the *data* from the date of *publication*, and the several calendars in use.
- **F5 — History keeps vanishing** (§2.2g, §7C). Memory — versions, vintages, prior states — must be a navigable dimension, not an afterthought.

A sixth, from §3.7: **synthesis must not mean scoring.** The CWMI's composite-index form "obscured more than it revealed and invited gaming." Any national view must be provenance-armored and must resist collapsing India's water into a single rank.

---

## 2. The object model — the durable core

This is the spine of the whole architecture and the part most worth getting right, because everything visible is a composition of these objects. It is deliberately Charter-independent: the same objects serve all three candidate questions. Names are provisional vocabulary for `naming.md` to ratify (P8); the Science Editor owns final terms.

### 2.1 The objects

1. **Place** — a location a claim can be made about. Not one hierarchy but several overlapping *place types* (§4): administrative areas, groundwater assessment units, river basins, rainfall grid cells, and point features (monitoring stations, reservoirs, wells). *Why it exists:* readers arrive with a place ("my district"); the atlas must resolve any place-shaped question to real geography without pretending the geographies nest.

2. **Indicator** — the *definition* of a measurable or derived quantity (e.g., "stage of groundwater extraction," "share of households with a functional tap"). Carries: its **dimension** (§5.1), its **physical type** (stock / flow / state-proxy / ratio — from F-note §2.2d), unit, definition, the **uncertainty class** it is capable of, its **knowledge tier** (§5.2), and its governing **Method**. *Why:* an indicator defined once, centrally, is an indicator that means the same thing on every page (P8) and cannot be silently redefined between pages.

3. **Observation** — a single *value* of an Indicator, for a Place, at a Vintage, from a Dataset. The atom of the atlas. Carries its own uncertainty class, verification status, and method version (these can vary by observation even within one indicator). *Why:* separating the Indicator (definition) from the Observation (instance) is what makes provenance and vintage attach to the actual number a reader sees (P3, P4, P9).

4. **Dataset** — a coherent set of Observations drawn from one Source with one cadence and license. *Why:* the unit at which access, licensing, and update risk are managed (problem-space §8.2).

5. **Source** — the upstream publisher/product an observation traces home to (CGWB DGWRA, JJM IMIS, IMD gridded rainfall, CWC bulletin, CPCB NWMP, …). Carries license, access-risk, publisher, update cadence. *Why:* P3 — every figure traces to its source *in one action*; the Source object is the destination of that action.

6. **Method / MethodologyVersion** — how raw data became an Observation, versioned. *Why:* P9 — when the method changes we say so publicly; versioning is what lets a trend survive a method change (F5).

7. **Uncertainty class** — the frozen taxonomy: *measured / estimated / modeled / projected / self-reported-by-interested-party.* **[ONE-WAY DOOR]** the taxonomy itself is set in Reconcile and owned by the Director (`roles.md`); used provisionally here per problem-space §5. *Why:* F2 — the single most important structural defense against laundering estimates into facts.

8. **Verification status** — distinct from uncertainty class: whether a figure is independently corroborated, self-reported by an interested party, or contested. *Why:* problem-space §8.1 names re-presenting unverifiable official numbers as *the gravest failure available to this project*; the model must be able to say "self-reported, uncorroborated" as a first-class fact.

9. **Vintage** — the time model (§6). Distinguishes *as-of date of the data* from *date of publication* from the applicable *calendar* (water year / monsoon season / fiscal year / assessment round). *Why:* F4 — a true number read on the wrong calendar becomes a false conclusion.

10. **Seam (Connection)** — a first-class relationship between two Indicators and/or Places representing a causal or dependency link (rain→recharge, scheme→source, procurement→aquifer, quality→effective-availability). Carries the evidence behind it and its own honesty tier. *Why:* **F1** — the seams are where understanding lives and where no agency looks. Making the seam an object, not a stray hyperlink, is the single most distinctive decision in this architecture.

11. **Story** — an editorial narrative that composes Places, Indicators, and Seams into an argument, citing Sources. References *living* Observations (by indicator+place+vintage), never hard-coded numbers. *Why:* P6 (design is an argument) and P9 (a story that hard-codes a figure rots the day the figure updates).

12. **View** — a named, linkable composition of Observations for a Place and/or Theme that **declares the Question it answers.** Dashboards, maps, and indicator pages are all Views. *Why:* P1/P2 made structural — no View may exist that does not state, in one sentence, the real question it answers.

13. **Question** — the real-person question a View or Story is built to answer. *Why:* P1 — "if we cannot write that sentence, we do not yet have a product." Elevating Question to an object forces every page to justify its existence.

### 2.2 The relationships (the edges are the point — F1)

```
Indicator ──measuredFor──▶ Place ──at──▶ Vintage           ⇒ Observation
Observation ──from──▶ Dataset ──publishedBy──▶ Source
Observation ──classifiedAs──▶ UncertaintyClass
Observation ──verifiedAs──▶ VerificationStatus
Observation ──derivedVia──▶ MethodologyVersion
Place ──crosswalkedTo──▶ Place            (via a Crosswalk carrying method + error + vintage)
Seam ──connects──▶ {Indicator | Place | Dimension} ×2
Seam ──evidencedBy──▶ Observations ──explainedBy──▶ Story
Story ──references──▶ {Places, Indicators, Seams} ──cites──▶ Sources
View ──answers──▶ Question ──composedOf──▶ Observations ──scopedTo──▶ Vintage
```

Two properties of this graph do the heavy lifting:

- **Provenance is a walk, not a lookup.** From any Observation a reader reaches Source, Method, Uncertainty class, Verification status, and Vintage in one step each — the mechanical form of P3/P4.
- **The seam is symmetric with the node.** A reader can navigate *from a place to its connected forces* just as easily as *from a force to the places it acts on*. This is what an institution-organized portal structurally cannot do (problem-space §3.9), and it is why cross-linking (§8) is core content here, not a convenience.

---

## 3. The IA principles (Charter-independent)

Eight rules any current or future page of the atlas must obey. Each states the failure it prevents and the reader question it enables. These are the constitution and the problem-space made operational for structure.

1. **Question-first, never institution-first.** No top-level area is an agency or a dataset. Navigation is organized by *place, theme, seam, and question.* *Prevents:* the landscape's universal failure (problem-space §3.9 #1). *Enables:* "Is my district running out of water?" instead of "which portal do I open?"

2. **Every View declares its question and answers it on arrival.** No View exists without a stated Question object; none opens as a blank control panel (P2). *Prevents:* the abandoned dashboard. *Enables:* understanding in the first minute.

3. **Provenance and uncertainty travel with the number, everywhere.** Every Observation on screen carries — reachable in one action — its source, vintage, uncertainty class, and verification status (P3, P4; F2). *Prevents:* the laundering risk (§8.1 of problem-space). *Enables:* "how do we know this, and could I check it?"

4. **The seam is a place you can go.** Relationships (§2.1 #10) are navigable objects with their own pages, not decorative links. *Prevents:* the eleventh silo (problem-space §6.6). *Enables:* "why is my aquifer falling in a good rain year?"

5. **Time is a dimension, not a snapshot.** Every figure exposes its history; prior vintages, assessment rounds, method versions, and boundary vintages are reachable (P9; F5). *Prevents:* the amnesia that destroys trends. *Enables:* "is this better or worse than before — and would we even know?"

6. **Comparability by construction; no false equivalence.** Shared units, shared vocabulary, shared indicator definitions across places and (eventually) observatories (P8). But two things are never forced into one frame when the crosswalk error or calendar mismatch would mislead (F3, F4). *Enables:* honest cross-district and cross-year reading.

7. **Honesty has its own address.** "How we know" — sources, methods, the uncertainty taxonomy, and the memory/version record — is a first-class product area (§9), not buried in a footer. *Prevents:* confidence theater. *Enables:* "show me your work" as a destination, not a scavenger hunt.

8. **Refuse to fake, refuse to claim.** The architecture must be able to *show absence*: a Tier-2 measurement gap renders as an honest "not known at trustworthy quality," a Tier-3 question as "open." Empty and low-confidence states are designed, not hidden (problem-space §5). *Prevents:* the null result being faked past. *Enables:* trust that the silences are honest too.

---

## 4. Geographic navigation hierarchy

This is the hardest structural problem in the atlas, and the problem-space names why (§2.2b): India's water geographies **do not nest.** The architecture must hold several at once and be honest about the joins between them.

### 4.1 The place types (parallel hierarchies, not one tree)

- **Administrative** — Nation → State/UT → District → Block/Tehsil/Mandal → Village/Habitation. *The spine most readers identify with.*
- **Groundwater assessment units** — CGWB's ~7,000 units, roughly block-level but redrawn between rounds. *Where the groundwater verdict lives.*
- **Hydrological** — Basin → Sub-basin → Watershed. *Where water actually moves.*
- **Rainfall grid** — 0.25° cells (and IMD meteorological districts). *Where rain is measured.*
- **Point features** — monitoring stations, wells, reservoirs, gauges. *Where readings are actually taken.*

### 4.2 The spine and the crosswalks

- **[ONE-WAY DOOR / recommend]** Adopt the **District** as the *default spine* — the geography to which others are crosswalked — because it is the unit readers name, the unit most non-spatial data already uses, and the unit at which most stakeholders in problem-space §4 act. This is a GIS + Reconcile decision recorded via Decision Record (comparability-affecting; `roles.md`); I recommend, I do not decide.
- Every non-spine place reaches the spine through an explicit **Crosswalk** object (§2.1) that carries its method, its **error characterization**, and its **vintage**. The atlas *never* silently reprojects one geography onto another (that is the ecological fallacy the GIS role exists to prevent, `roles.md`).
- Where a crosswalk's error is large enough to change a reader's conclusion, the finer view is **withheld or labelled**, not fudged (Principle 8; problem-space §3.3 on within-block variation).

### 4.3 The harm floor

**[ONE-WAY DOOR]** The finest geography shown is bounded by the Director's harm review (P10; problem-space §8.3): the coarsest unit at which claims stay true and the finest at which they stay harmless (§9 Q12 of problem-space). Village/habitation-level views exist in the model but are gated behind that review — small-area water data intersecting caste geography is named as an individual-harm risk.

*Why this hierarchy exists / questions it enables:* it lets a reader move "up" for context and "down" for specificity within *one* geography, and "across" to another geography only through an honest, error-labelled crosswalk — enabling "how does my district compare?", "what basin am I in?", and "is the block verdict fine-grained enough to mean my well?" without ever committing a silent spatial lie.

---

## 5. Indicator organization

Indicators are organized on two orthogonal axes, both taken from the problem-space rather than invented — a **thematic** axis (what dimension of water security) and an **honesty** axis (how well we can know it). Every Indicator sits at one cell of this matrix.

### 5.1 Thematic axis — the five dimensions (problem-space §2.1)

1. **Availability** — how much water, where, when (rainfall, recharge, reservoir & tank storage, aquifer stock).
2. **Access** — whether water reaches people (tap coverage, source type, distance, equity).
3. **Quality** — whether it is safe (arsenic, fluoride, nitrate, salinity, BOD, polluted stretches).
4. **Reliability** — whether access persists (functionality, intermittency, source sustainability, non-revenue water).
5. **Resilience & governance** — whether the system absorbs shocks and corrects itself (storage buffer, disputes, drought declaration, scheme convergence).

*Why these and not the agencies:* the dimensions are question-shaped ("is it safe?" = Quality), the agencies are institution-shaped. Organizing indicators by dimension is Principle 1 applied to the taxonomy itself.

### 5.2 Honesty axis — the three knowledge tiers (problem-space §5)

- **Tier 1 — integration gaps:** data exists and can be joined (the place-based ledger, scheme-on-source). *The atlas can show these.*
- **Tier 2 — measurement gaps:** data does not exist at trustworthy quality (actual extraction, tap functionality, small water bodies, urban balances). *The atlas must refuse to fake these — it shows them as gaps with quantified uncertainty or not at all.*
- **Tier 3 — epistemic gaps:** nobody knows (trend-vs-artifact, climate attribution at decision scale). *The atlas must refuse to claim these — it frames them as open questions.*

Tier is a **required attribute of every Indicator**, and it governs what UI the eventual design is *allowed* to give it (a Tier-2 figure may never render as a confident single number). This is Principle 4 made structural.

### 5.3 Physical type — the anti-confusion tag (problem-space §2.2d)

Every Indicator is also tagged **stock / flow / state-proxy / ratio**, so the architecture can prevent the discourse's most common error — reading a good-rain-year *flow* ("110% of normal") as a water-security *state*. Views may not place a stock and a flow in a way that invites the confusion without labelling.

*Questions this organization enables:* "show me everything about water *quality* in my district" (thematic), "which of these numbers is actually measured versus modelled?" (honesty), "is this a one-year flow or the standing stock?" (physical type).

---

## 6. The temporal model

F4 and P9 make time a first-class axis, not a filter. The Vintage object distinguishes, for every Observation:

- **As-of date** — the period the *data describes* (e.g., CPCB "2025" describes 2022–23 water; the model records 2022–23).
- **Published date** — when it was released (the source of the lag readers must see).
- **Calendar** — water year (Jun–May) / monsoon season / fiscal year / assessment round — declared, never assumed.
- **Version** — the Method and boundary vintage under which it was produced.

On top of this sits the **memory model** (problem-space §7C): prior vintages and prior published states are retained and reachable, so a reader (and a researcher) can reconstruct a trend the official source overwrote. History is a destination (§9), and "what did this say before?" is a supported question — a duty Principle 9 imposes on the studio's own work and, here, a distinctive public good.

---

## 7. Story organization

Stories are the atlas's editorial voice (P6) and its bridge to the reader who does not arrive with a place or an indicator in mind. Organization:

- **By question** — Stories are indexed under the real questions they answer (problem-space §4, §7G), mirroring the Question objects, not under topics-as-taxonomy.
- **By seam** — the highest-value Stories explain a Seam (§2.1 #10): *why coverage can rise while security falls*, *why a good monsoon didn't refill the aquifer*, *what procurement policy did to the water table*. These are where new public understanding lives (problem-space §7F).
- **By place and by dimension** — secondary indexes, so a district page can surface "Stories about here" and a theme page "Stories about quality."

Every Story references **living Observations** (so it updates and dates itself) and carries the same provenance/uncertainty discipline as a View — a Story may not claim beyond the uncertainty class of the figures it cites (the Science Editor's claim-strength line, `roles.md`). *Questions enabled:* "explain this to me," "why is this happening," "what changed and how do we know."

---

## 8. Dataset & source organization, search, and cross-linking

### 8.1 Dataset & source organization

Sources and Datasets get **canonical pages** — one per Source, one per Dataset — that serve as the terminus of every provenance walk (§2.2) and the home of license, cadence, access-risk, and known-limitations (problem-space §3, §8.2). *Why:* P3 requires a single obvious destination for "where did this come from"; making Source a first-class page (not a citation string) is that destination, and it is also where the memory model exposes a source's own version history.

Crucially, sources are **not** a top-level navigation area for readers organized *by agency* — that would reintroduce the institution-first failure. They are reached *through* the figures that cite them (pull, not push), and gathered in the "How we know" area (§9) for those who come looking.

### 8.2 Search model

Search is **question-first and place-first**, because that is how the audiences in problem-space §4 actually arrive:

- **Place resolver** (primary) — a district/state/village name resolves to its Place dashboard. Most readers arrive with a place.
- **Question routing** — a natural-language question ("is my tap water safe?") routes to the best-matching View or Story via the Question objects.
- **Indicator / Source / Story lookup** — direct addressing for the researcher and journalist.
- **Facets** — dimension (§5.1), knowledge tier (§5.2), uncertainty class, verification status, vintage. *Faceting by tier and verification status is itself an honesty feature* — a reader can ask to see "only measured, only corroborated" figures.

Search returns **Views that declare their question**, never a raw list of layers to assemble (the anti-WRIS commitment, problem-space §3.2).

### 8.3 Cross-linking (the connective tissue — F1)

The atlas is a graph, and these links are mandatory, not optional:

- Every **Observation → Source, Method, Vintage, prior vintages** (provenance + memory).
- Every **Place → its parents/children in each geography, its crosswalked units, its neighbors, its Stories, its Seams.**
- Every **Indicator → its Seams, its Stories, its Source, its Method, everywhere it is observed.**
- Every **Seam → the Places and Indicators it connects, its evidence, its explaining Story.**
- Every **Story → the living Observations it cites** (so it never rots).

*Why:* these edges are what let a reader traverse from a symptom to its cause across a silo boundary — the one movement the entire existing landscape cannot support, and the reason the atlas exists.

---

## 9. Product areas & dashboard hierarchy

The **Charter-independent** skeleton of product areas — true under any of the three candidate questions — is:

- **Places** — find and read a place (§4). *Contains* the Place dashboards: Nation → State → District → (Block/Assessment Unit, crosswalk-honest) → Village (harm-gated).
- **Dimensions** — the five thematic areas (§5.1), each a Theme dashboard.
- **Seams** — the connections (§2.1 #10; F1) as browsable, explained relationships.
- **Stories** — the editorial index (§7).
- **How we know** — the honesty area (Principle 7 above): sources, methods, the uncertainty taxonomy, downloads, and the **memory/version record** (§6). This area is non-negotiable and distinctive; it is Principle 3/4/9 given an address.

**Dashboard hierarchy (Charter-independent shape):**

```
National view (synthesis — NON-scoring, provenance-armored)   [see §10 fork + §12 OWD-6]
   ├── Place dashboards      (State → District → Block/Unit → Village*)
   ├── Theme dashboards      (one per dimension: Availability, Access, Quality, Reliability, Resilience)
   ├── Seam views            (rain→recharge, scheme→source, procurement→aquifer, quality→availability, …)
   ├── Indicator pages       (canonical definition + every observation + provenance + history)
   ├── Source/Dataset pages  (provenance terminus + license/cadence/access-risk + version history)
   └── Story index
        * village-level gated behind the §4.3 harm floor
```

What is **[CHARTER-DEPENDENT]** and therefore *not* fixed here: **which of these is the front door**, what the **default view** shows first, and the **relative emphasis** among Places / Themes / Seams / Synthesis. That is the fork in §10.

---

## 10. The Charter-dependent surfaces — three forks

The anchoring one-sentence question (problem-space §9 Q4) and the audience order (Q5) determine the front door, the default view, and the primary navigation. There are three documented candidates. I present the IA each implies, so the fork is decision-support for Frame. **The choice is the Director's, via a frozen Charter (§12, OWD-1/2/3).**

### Fork A — "Is my district running out of water?"
- **Hero object:** Place (District). **Audience-first:** curious citizen / farmer.
- **Front door:** the place resolver. **Default view:** *your* district's availability-led ledger, answering the running-out question in the first minute.
- **Primary nav emphasis:** Places → Dimensions → Seams. Synthesis is secondary.
- **Risk it must manage:** leans on groundwater/extraction figures that are Tier-2 (problem-space §5) — the honesty axis (§5.2) must be loud.

### Fork B — "Is the water reaching people actually safe and reliable?"
- **Hero objects:** Access + Quality + Reliability dimensions, read at a place. **Audience-first:** citizen + journalist.
- **Front door:** a place-or-question entry landing on the service/quality picture. **Default view:** coverage held honestly against functionality and source condition (problem-space §7E — "the politically hottest opportunity").
- **Primary nav emphasis:** Dimensions (service side) → Places → Seams (scheme→source).
- **Risk:** the laundering risk is sharpest here (self-reported JJM data); verification status (§2.1 #8) is load-bearing.

### Fork C — "Is India's water getting better or worse, and how would we know?"
- **Hero objects:** Synthesis + the memory model + the honesty area. **Audience-first:** journalist / policymaker / researcher (the CWMI-vacancy play, problem-space §7H).
- **Front door:** the national view — **explicitly non-scoring** (§1 note; problem-space §3.7) — plus "How we know" as a near-front-door destination.
- **Primary nav emphasis:** Synthesis → Themes/Trends → Places → the honesty area.
- **Risk:** "cross-sector synthesis embarrasses someone by construction" (§7H); checkability (Principle 7 above) is the survival trait, so "How we know" is promoted, not buried.

*These are not cosmetic variants — they choose the hero object, the first-minute answer, and the audience order.* That is exactly why the choice belongs to the Charter and not to this session.

### User journeys (audience-conditional)

The atlas serves the audiences enumerated in problem-space §4. Their journeys share the same object graph but enter at different doors — and **which door is the default depends on the audience order the Charter sets.** Sketches (entry → path → the decision unblocked):

- **Rural household / citizen** — place resolver → my district → Access + Quality + Reliability, with source-sustainability → *whether to trust the tap.*
- **Farmer** — my district → Availability seam (monsoon × reservoir × water-table trend) → *what to sow / whether to deepen the borewell.*
- **Journalist** — place or claim → verification status of a coverage figure; drought-vs-mismanagement attribution via the rain→storage→extraction seam → *whether a government claim checks out.*
- **Researcher** — Indicator/Source pages → harmonized, versioned Observations + crosswalks + downloads (the memory model pays off here) → *skip the re-scraping tax.*
- **NGO / practitioner** — cross-district comparison on a dimension → stable baselines & trends → *where to work / whether it worked.*
- **District official** — my district → Seam views that join what their MIS cannot (scheme→source sustainability) → *scheme convergence / source-risk triage.*
- **Policymaker / planner** — synthesis + policy seams (procurement→aquifer) → *is the flagship working; what is the trade-off.*
- **Student / educator** — Stories + Dimensions → a teachable mental model → the shared understanding whose absence problem-space §2.2 documents.

Two structural facts from problem-space §4 that the IA already honors: **every journey crosses at least two silos** (hence the Seam object), and **the most-affected are the least reachable directly** (hence Stories and intermediary-facing paths — but whether reach is direct or via intermediaries, and in which languages, is **[CHARTER-DEPENDENT]**, §12 OWD-2/3).

---

## 11. Principles for future expansion

The architecture must grow without breaking — Principle 9 and Principle 11 applied to structure. Rules:

- **A new Indicator enters only fully specified** — dimension, physical type, unit, uncertainty class, knowledge tier, source, and method — or it does not enter. No orphan metrics.
- **A new Source enters the Source Register first** — with license, cadence, and access-risk — before any Observation citing it is shown (problem-space §8.2).
- **A new geography must ship with its Crosswalk to the spine** — method, error, vintage — or it stays isolated, never silently joined (§4.2).
- **A new Story references living Observations**, never hard-coded numbers, so it dates and updates itself (§7).
- **A new Seam declares its evidence and honesty tier** — a claimed connection with no evidence is a hypothesis, labelled as one, not a fact.
- **A new Dimension is Charter-level** — the five are foundational; adding a sixth reopens Frame.
- **The model is studio-general where it can be.** Place / Indicator / Observation / Source / Method / Uncertainty / Vintage / Seam / Story / View are candidates for the shared studio canon (P11) — an Air or Health observatory should reuse them, swapping only the domain-specific dimensions and place types. This document flags that generalization as a compounding opportunity for the studio (see §13), not a decision to make here.

*Why these rules exist:* they make the honest thing the easy thing and the dishonest thing structurally impossible — an indicator with no uncertainty class simply cannot be added, a source with no license simply cannot be cited. The architecture enforces the constitution instead of relying on discipline.

---

## 12. Open questions & decisions needed (all reserved for the Director)

Grouped by the phase that must consume them. Seven are one-way doors; none is decided here (N6).

**Charter (Phase 1) — must be frozen before the IA can collapse from three forks to one:**
- **OWD-1 — The anchoring one-sentence question** (§10; problem-space §9 Q4). Determines the hero object and the front door.
- **OWD-2 — The audience order** (problem-space §9 Q5). Determines the default door and whom the first minute is designed for. Includes the direct-vs-intermediary and multilingual-reach question.
- **OWD-3 — The scope edge** — which of the five dimensions, which seams, and which geographies are in v1. Determines the size of the object graph at launch.
- **OWD-6 — Whether the atlas performs national synthesis, and the standing constraint that if it does, it is non-scoring and provenance-armored** (§10 Fork C; problem-space §3.7, §7H).

**Ground / Reconcile (Phases 2–3):**
- **OWD-4 — The declared spine geography and its crosswalk methods** (§4.2). Recommended: District. GIS + Director, via Decision Record (comparability-affecting).
- **OWD-5 — The uncertainty taxonomy** (§2.1 #7). Used provisionally here (problem-space §5); frozen in Reconcile, owned by the Director.

**Harm review (Director):**
- **OWD-7 — The geographic harm floor** (§4.3; problem-space §9 Q12) — the finest unit shown, per Principle 10.

**Non-blocking, for later Design:** the concrete Question inventory (which real questions get first-class Views), and the first set of Seams to build (each needs a Ground/Reconcile feasibility verdict — problem-space §9 Q11).

---

## 13. Notes for the studio (recommendations, not rule changes)

Per the canon's instruction to identify gaps rather than invent rules (`CLAUDE.md`; `roles.md` "roles we deliberately did not create"):

1. **"Information Architecture" is not a named artifact in the canon.** The workflow folds IA into the Design Brief (Phase 4, Product Designer). This session was commissioned as standalone IA ahead of Frame; I have therefore produced a *pre-Charter foundation* rather than a Design-Brief section, and recommend the canon either (a) recognize a pre-Design IA-foundation artifact, or (b) treat this file as a draft input that is absorbed and superseded by the Design Brief once Phases 0–3 complete. Director's call. This mirrors the same finding `problem-space.md` §11 made about its own artifact type.

2. **The object model is a compounding opportunity (P11).** The Place / Indicator / Observation / Source / Method / Uncertainty / Vintage / Seam / Story / View model is largely domain-neutral. If it holds, it belongs in the studio canon (a shared "observatory object model") so the next observatory inherits it. Flagged for promotion, not promoted here.

3. **The sequence should now return to Frame.** The highest-value next action is not to extend this document but to open **Phase 0/1** and freeze a Charter answering OWD-1/2/3. The moment that exists, this IA resolves to a single concrete architecture and moves into the Design Brief.

---

*End of document. Nothing herein is frozen; no one-way door is closed. This foundation waits on a Charter to become the atlas's canonical information architecture.*

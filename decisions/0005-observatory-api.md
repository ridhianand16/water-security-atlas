# DR-0005 — The read-only Observatory API: a reusable Platform capability (a Studio change proposal)

- **Status:** **Proposed** — a **Studio change proposal**, drafted by the Lead Platform Engineer session (B05), for the Product Director to route to the Studio. Not in force and freezes nothing until signed (N2, N6). The first Observatory API (Water Security Atlas, `/v1`) is **built and runs** against the concept **provisionally** — clearly labelled, nothing published — exactly as DR-0003/DR-0004 built their slices against proposed canon.
- **Date:** 2026-07-10
- **Decider:** Product Director (pending) → Studio, if the change touches canon. Per `architecture.md` X1 / `technology.md` E1: adding a Platform component or a role is a one-way door recorded as a Decision Record and decided at canon level.
- **Phase:** 5 — Build (first runtime interface), reporting two canon gaps upward rather than resolving them locally.
- **Type:** One-way door — a proposed **Platform** capability + a **role** clarification. **Recorded as a recommendation; not silently adopted** (`philosophy.md` "AI-first"/judgment-stays-human; `CLAUDE.md` collaboration rule; workflow N8/O3).
- **Depends on:** DR-0001…DR-0004; `../public-data-lab/studio/architecture.md` (the Studio/Platform/Observatory tiers, D1–D6), `technology.md` (T1, §1/§3/§9/§10, E1–E5); the immutable snapshot set `district-availability/snap1-094619ca795e` (B04) and the Dataset/integration Versions beneath it.
- **Canon note:** Written against the studio canon consolidated in `../public-data-lab/studio/` on 2026-07-04. Applies its concepts provisionally and is subordinate to that canon once ratified.

---

## 1. Context — what B05 built, and the two gaps it surfaced

B05's objective was the observatory's first **runtime interface**: expose the B04 Publication Artifacts through a stable, versioned, **read-only** API that computes nothing and never becomes an application backend. It is built and runs (`npm run api:build && npm run api:serve && npm run api:demo`, 13/13 checks); the design and validation are in `docs/api-architecture.md`.

Building it surfaced two things the canon does not settle, and one it does.

**What the canon already settles (no new decision needed).** `architecture.md` is deliberately silent on APIs — *"it deliberately says nothing about frameworks, languages, databases, APIs, deployment."* `technology.md` §3 already authorizes **Cloudflare Workers at named seams** — *"the one-action provenance trace, search queries, … authenticated data downloads"* — and §1 makes the whole platform static-first, compute-at-build, edge-served (T1). **A read-only serving layer over immutable artifacts is therefore already within the granted technology remit.** It uses the incumbent stack (TypeScript over Web-standard `Request`/`Response`, an R2-compatible storage seam) exactly as authorized; it needs **no new technology Decision Record to exist.**

**Gap 1 — there is no *named, reusable* Observatory API component.** The engine B05 wrote (`api/platform/`) is observatory-agnostic: an observatory supplies a route map + metadata and is served, computing nothing. This is the third domain-neutral pattern the observatory has produced (after the ingestion engine and the cross-dataset composition). Whether it becomes a **Platform** capability — global, versioned, inherited by every future observatory — is a one-way door the canon does not yet record.

**Gap 2 — "Lead Platform Engineer" is not a canonical role.** The B05 session prompt assigned that title, but `architecture.md` (line 237) and `technology.md` (§257) both refuse a standing "Platform Engineer" *"until scale genuinely demands one"*, assigning delivery technology to the **Product Engineer**. The session role is honored as a **task assignment**; whether it becomes a **standing seat** is the second one-way door.

---

## 2. Decision (recommended — for the Director / Studio to accept, revise, or reject)

**Recognize the read-only Observatory API engine as a reusable Platform capability, kept local until a second observatory needs it, then promoted by this record. Create no new standing role.** Two framings; the recommendation is **Option A** (minimal).

### Option A — *Local now, promote on the second observatory* (recommended)

- **The engine stays in the observatory** (`api/platform/`) as a clean, liftable, observatory-agnostic module. It is written to be promoted — zero WSA imports, its own content-address primitive, a `StorageAdapter` seam — but it is **not** moved to `../public-data-lab/` today. This honors `architecture.md` X3 (*"keep it local until a second observatory actually needs it — premature globalization is speculative structure"*) and X4 (*"promotion is the Compound step … when a second project would benefit"*), exactly as DR-0004 kept the composition pattern local.
- **The promotion trigger is named** so the climb is anticipated, not improvised: *when a second observatory needs a runtime API, promote `api/platform/` to `../public-data-lab/` (a `platform/api` package or the playbooks), consolidating its content-address primitive with `pipeline/src/lib/hash.ts` into one studio-wide hash, and add a **stack-version** entry for the API engine (T8).* Each observatory then records the engine version it was built against.
- **No new role.** The API's delivery is the **Product Engineer's**, mirroring `technology.md` §257 (*"delivery technology to the Product Engineer … no third tier until scale forces it"*). "Lead Platform Engineer" remains a task label, not a seat. If a recurring Platform gap later appears that neither the Data Engineer nor the Product Engineer can own, *that* is the moment to propose the role — by its own Decision Record.

The capability carries these invariants (the API analogue of DR-0004's P-1…P-6), each already implemented and gated:

- **A-1 Serves only artifacts.** Every response is an existing Publication Artifact or a declared JSON-Pointer subtree of one. The API adds no second representation of the data (the Director's B05 challenge, resolved in `docs/api-architecture.md` §1).
- **A-2 No runtime computation.** The runtime only routes, loads, serializes, caches, negotiates versions, and errors. No analytical work, no database, no runtime join, no DuckDB. *(Implemented: `server.ts` is a pure Web-Fetch handler; figures are copied byte-for-byte; gate `G-REGISTRY` proves indexes carry no figures.)*
- **A-3 Provenance, class, and Dataset Versions preserved and surfaced.** Carried in the body (unchanged from the artifact) and on every response's headers (`X-WSA-Publication`, `X-WSA-Dataset-Versions`, canon/data-model/stack). *(D4/M3/M5.)*
- **A-4 Publication inherited and visible.** A response is publishable only if its artifact is (INV-8); the block is surfaced on every response. *(Both inputs blocked today ⇒ the API publishes nothing.)*
- **A-5 Deterministic & reproducible.** The route manifest is content-addressed from the artifacts with vintage clocks excluded (M5); the same Dataset Versions reproduce the same responses (INV-7/T5). *(Determinism gate + [A8].)*
- **A-6 Portable, exit walkable.** The handler is WinterCG-standard (Cloudflare Worker unchanged); storage is behind a `StorageAdapter` (filesystem → R2, S3-compatible, config not rewrite). *(T2/T3/§9/§14.)*

### Option B — *Ratify a Platform "Observatory API" component now*

Name a Platform component in `architecture.md`'s standard shape (definition, global/local, owner, dependency direction, home) and give the engine a home in `../public-data-lab/` immediately, alongside a stack-version entry in `technology.md`. **Dispreferred** for now: with one observatory it is premature globalization (X3, T6), and it duplicates the discipline B02/DR-0004 already established — wait for the second sample. Promote to Option B when a second observatory demonstrates the engine's generality in practice.

**Ownership.** The API is the Product Engineer's, exactly as dataset-to-reader delivery is; the Director is accountable. No new role (mirrors `data-model.md`/`architecture.md` "this implies no new role").

---

## 3. Alternatives considered

- **Compile a per-endpoint "API bundle" (a second representation of the data).** Rejected on the Director's challenge: it re-serializes the District Snapshot into a redundant layer. The API serves the existing artifacts instead (`docs/api-architecture.md` §1). *This is the central architectural decision of B05.*
- **Serve business logic / runtime joins / a query language / DuckDB at request time.** Rejected by the brief and T1: all analytical work is Build's; the runtime is a publication layer.
- **Promote the engine to the Platform now (Option B), or create a standing Platform Engineer.** Rejected as premature — one observatory, one need. `architecture.md` X3 and `roles.md`'s refusal to invent a seat before scale demands it both counsel waiting for the second sample.
- **Invent an observatory-only API abstraction and say nothing.** Rejected explicitly by `CLAUDE.md` ("propose the Studio change instead of creating observatory-specific infrastructure"; "record improvements as recommendations rather than silently changing the process") — hence this record.

## 4. Consequences accepted (on signature)

- The observatory may serve its Publication Artifacts through the read-only API as a first-class runtime interface, versioned (`/v1`) and content-addressed, carrying A-1…A-6.
- **Publication stays blocked** (INV-8): the API surfaces the block on every response and publishes nothing until *both* input Dataset Versions clear (DR-0003 signature + per-resource GODL confirmation).
- The **reusable API engine** (`api/platform/`) is a **candidate for promotion** to `../public-data-lab/`, on the named trigger (a second observatory), alongside the ingestion-engine and composition-pattern promotions already flagged (DR-0004 §4; snapshot-strategy §5.5.2). Flagged for the Director; **not promoted here.**
- **No new standing role** is created; "Lead Platform Engineer" remains a task assignment, Product-Engineer-owned.

## 5. What this does not decide

- **Deployment to Cloudflare** — the Worker + R2 adapter + Wrangler config are designed for and demonstrated in shape (WinterCG handler, storage seam) but not deployed; a deploy is its own step.
- **The response schema** — it mirrors the B04 snapshot, which is PROVISIONAL until the **Design Brief** (Phase 4) constrains the reader-facing fields; `/v1` is re-cut then (pointers change, engine does not).
- **A reader-facing AI / search-service escalation** — the API ships the simplest prebuilt search index (§6); the D1-FTS / dedicated-search rungs remain deferred (`technology.md` E2), each its own decision.
- **Whether `architecture.md` / `technology.md` are themselves ratified** — they remain proposed; this DR is subordinate to them once ratified.

## 6. Signature block

- **Product Director:** ☐ Accept (Option A) · ☐ Accept (Option B) · ☐ Accept with revisions · ☐ Reject. *(Unsigned. Drafted by the Lead Platform Engineer session, B05, 2026-07-10; in force only on the Director's signature — N2. If accepted as Option A, no canon edit is required now; the promotion trigger and role clarification are recorded for the next session. If Option B, the Studio adds a Platform "Observatory API" component to `architecture.md` and a stack-version entry to `technology.md`, and observatories record the engine version on their next build — T8.)*

# Water Security Atlas — Observatory API: Architecture & Report (B05)

**Artifact:** `docs/api-architecture.md`
**Position in the lifecycle:** **Phase 5 (Build)** — the runtime interface between the observatory's
publication artifacts and every consumer. B01 built the ingestion engine (IMD rainfall); B02 proved it on
an inverse dataset (CWC reservoirs); B03 integrated the two; B04 minted the canonical **District Snapshots**
— *"the single contract between the backend and every consumer."* **B05 asks: can we expose those artifacts
through a stable, versioned, read-only API that computes nothing, without inventing a second representation
of the data?**
**Drafted by:** Lead Platform Engineer session (B05), for the Product Director.
**Canon:** Written against the studio canon in `../public-data-lab/studio/` (2026-07-04) — `architecture.md`
(the global/local spine, D1–D6), `technology.md` (T1 static-first, §1/§3 edge-served, §9 R2, §10 caching),
`philosophy.md` (P3 provenance, P4 uncertainty, P9 build-for-the-decade). Precedence: **canon → Mandate →
Charter → Methodology → build-pipeline.md → this document.**

> **Status. Built, runs on real data, serves nothing published.** `npm run api:build` compiles a route
> manifest over the immutable B04 snapshot set; `npm run api:serve` serves it locally; `npm run api:demo`
> proves the validation points (13/13 checks). Publication is blocked (INV-8), inherited from the artifacts
> and surfaced on every response (`X-WSA-Publication: blocked (INV-8)`). The API adds **no new representation
> of the data** — it resolves each request to an existing Publication Artifact and returns it with HTTP headers.
> **The one rule that governed every choice:** *the API is a publication layer, not an application backend —
> if a response is not already an artifact (or a declared subtree of one), the API does not serve it.*

---

## 1. The architectural decision that shaped everything: no new data layer

The first design of this session compiled a per-endpoint **"API bundle"** — one pre-serialized response body
per route. The Product Director challenged it: *the District Snapshot is already the backend contract; can
the API simply serve the existing Publication Artifacts, rather than create another representation of the same
information?* Applying the Director's three-question test to every proposed output settled it:

| Proposed output | 1 · Already a Publication Artifact? | 2 · If yes, why not serve it directly? | 3 · If no, is it genuinely API-specific? | Verdict |
|---|---|---|---|---|
| `/v1/districts/{id}` | **Yes** — the whole `<place_id>.json` | (no reason to reshape) | — | **Serve directly** (`artifact`) |
| `/v1/districts/{id}/rainfall` | Subtree of that snapshot (`/indicators`) | — | — | **Subtree pointer** (`artifact-view`) |
| `/v1/districts/{id}/reservoirs` | Subtree (`/regional_context`) | — | — | **Subtree pointer** |
| `/v1/districts/{id}/availability` | Subtree (`/dimension_coverage/0`) | — | — | **Subtree pointer** |
| `/v1/datasets`, `/v1/districts` | **Yes** — `snapshot-set-manifest.json` (`/inputs`, `/districts`) | — | — | **Subtree pointer** |
| `/v1/snapshot-set` | **Yes** — the set manifest | (no reason to reshape) | — | **Serve directly** |
| `/` , `/v1/search` | **No** | — | **Yes** — discovery & search index | **Generated metadata** |
| `/v1/sources`, `/v1/methodology` | Denormalized inside snapshots; canonical home is the Source Register / methodology docs | — | **Yes** — a deduplicated cross-artifact **registry** no single artifact provides | **Generated metadata** |
| `/v1/health` | **No** | — | **Yes** — operational liveness | **Runtime** |

The bundle was re-serializing the district data into a second shape — a redundant layer (`architecture.md`
X3/X6, *guard against reinventing what the studio already decided*). It was discarded. **The API's only
build output is API-specific metadata** — a route manifest, a discovery index, a search index, two reference
registries — none of which duplicates a figure. The data is served straight from the B04 artifacts.

This keeps the architecture the Director fixed exactly intact:

```text
Raw Data → Dataset Versions → Publication Artifacts → API → Reader
                              (B01/B02)  (B03/B04)     (B05)
```

The API is the **thinnest possible seam** on the right of the Publication Artifacts: it *routes, loads,
serializes, caches, negotiates versions, and handles errors* — and nothing else (the session brief's exact
list). No analytical work happens here; it all happened in Build (T1).

## 2. What the API build emits — and why each output is distinct (non-overlapping)

Everything the API build produces is metadata *about* the artifacts, not a copy *of* them. It lives in
`data/api/<manifest_id>/` and regenerates from a command (gitignored, like every other `data/` tree, T2/§9):

| Output | Distinct responsibility | Contains a figure? |
|---|---|---|
| `route-manifest.json` | Routing: route → artifact (+ optional JSON Pointer) + cache policy + ETag. The Director's named "route manifest". | No |
| `endpoint-index.json` | Discovery (`/`): the endpoint list, pinned Dataset Versions, documentation links. | No |
| `search-index.json` | A prebuilt substring index (`technology.md` §6). An index is metadata about data. | No (ids + short text) |
| `sources-index.json` | The observatory-wide **deduplicated** Source Register references — a registry no artifact provides. | No |
| `methodology-index.json` | The deduplicated methodologies + the documents that define them — a registry. | No |

A build-time gate (`assertFaithful`, `G-REGISTRY`) proves the registries carry only registry fields, so no
Observation value ever leaks into the API's own metadata.

## 3. The five resolve strategies (how a request becomes a response)

Every route names exactly one strategy. Each is a lookup/return; none derives a datum.

| Strategy | What the runtime does | Routes |
|---|---|---|
| `artifact` | Read the Publication Artifact via the storage adapter, return it **byte-for-byte**. | `/v1/districts/{id}`, `/v1/snapshot-set` |
| `artifact-view` | Read the artifact, return a **static JSON-Pointer subtree** (declared at build; values unaltered). | `…/rainfall`, `…/reservoirs`, `…/availability`, `/v1/datasets`, `/v1/districts` |
| `index` | Return a generated index artifact, verbatim. | `/`, `/v1`, `/v1/sources`, `/v1/methodology` |
| `search` | Return the prebuilt search index filtered by `?q=` (case-insensitive substring). | `/v1/search` |
| `health` | Merge live status/uptime onto the manifest summary. | `/v1/health` |

The request flow, end to end (a Cloudflare Worker runs the exact same handler; only the local `node:http`
bridge differs):

```text
GET /v1/districts/in-mh-pune/rainfall
  │  server.ts (pure Web-Fetch handler)
  ├─ method GET/HEAD?            else 405
  ├─ Accept allows JSON?         else 406
  ├─ routes.get(path) → RouteDef { strategy:'artifact-view',
  │      storage_key:'snapshots/district-availability/snap1-094619ca795e/in-mh-pune.json',
  │      pointer:'/indicators', etag:'W/"…"', cache:'revalidate' }
  ├─ If-None-Match == etag?      then 304 (no body)
  ├─ adapter.read(storage_key)   ← the EXISTING immutable snapshot artifact (fs today, R2 later)
  ├─ resolvePointer(doc,'/indicators')   ← pure selection; every value byte-identical to the artifact
  └─ 200 + headers: ETag, Cache-Control, X-API-Version, X-WSA-Publication, X-WSA-Dataset-Versions, …
```

The **domain knowledge** ("rainfall lives at `/indicators`") is *data* in the route manifest — the
observatory's resource mapping — never *logic* in the engine. That is what lets the Public Data Lab own the
engine while the Water Security Atlas owns only its route map.

## 4. Endpoint structure (v1)

`/v1` is the **contract** (response-grammar) version, in the path. The **data** version is the snapshot-set
id (`snap1-…`), carried on `X-WSA-Snapshot-Set` and in every body's `meta.source_artifact_id`. The two are
independent: a new contract is `/v2`; new data is a new snapshot set behind the same `/v1`.

| Method · Path | Resolves to | Notes |
|---|---|---|
| `GET /` , `GET /v1` | discovery index | endpoints, districts, pinned Dataset Versions, docs |
| `GET /v1/health` | runtime liveness | status, loaded artifact set, publication, version stamps |
| `GET /v1/datasets` | set manifest `#/inputs` | the pinned, immutable Dataset/integration Versions |
| `GET /v1/snapshot-set` | set manifest (whole) | the publication-artifact set descriptor, verbatim |
| `GET /v1/sources` | sources registry | deduplicated Source Register refs (→ `docs/source-register.md`) |
| `GET /v1/methodology` | methodology registry | methodologies + defining documents |
| `GET /v1/districts` | set manifest `#/districts` | the district index |
| `GET /v1/districts/{id}` | `<place_id>.json` (whole) | the complete District Snapshot, byte-for-byte |
| `GET /v1/districts/{id}/availability` | snapshot `#/dimension_coverage/0` | the availability dimension status |
| `GET /v1/districts/{id}/rainfall` | snapshot `#/indicators` | district-resolved rainfall (estimated, M7) |
| `GET /v1/districts/{id}/reservoirs` | snapshot `#/regional_context` | **state-scale** context, `attributed_to_district:false` |
| `GET /v1/search?q=` | search index, filtered | districts, indicators, datasets, sources |

There is deliberately no endpoint that bypasses the artifacts, no mutation, no query language, and no
DuckDB. `/districts/{id}/reservoirs` is named "reservoirs" but its body **leads with the non-attribution
flag** — the API cannot present a point-reservoir measurement as a district fact (INV-6; the honesty
constraint DR-0003/DR-0004 and B04 already enforce upstream).

## 5. Example responses (real output, `npm run api:serve`)

**`GET /v1/districts/in-mh-pune` — response headers** (the whole snapshot is the body; provenance rides the
headers):

```text
HTTP/1.1 200 OK
content-type: application/json; charset=utf-8
cache-control: public, max-age=300
etag: W/"38aac94d2847cfe8"
vary: Accept
x-api-version: v1
x-artifact-key: snapshots/district-availability/snap1-094619ca795e/in-mh-pune.json
x-wsa-snapshot-set: snap1-094619ca795e
x-wsa-publication: blocked (INV-8)
x-wsa-dataset-versions: v1-f64b25f21278,v1-c67135dcdeaf,ix1-3bcaf6179a93
x-wsa-canon-version: 2026-07-04
x-wsa-data-model-version: data-model.md@proposed-2026-07-04
x-wsa-stack-version: technology.md@proposed-2026-07-04
```

**`GET /v1/districts/in-mh-pune/rainfall`** returns the snapshot's `/indicators` subtree verbatim; one atom,
class and provenance intact:

```json
{
  "value": 5.702205, "unit": "mm",
  "uncertainty_class": "estimated",
  "method": "sum of daily district areal-averages over 4/30 observed days",
  "coverage": { "days": 4, "days_possible": 30, "fraction": 0.133, "is_complete": false },
  "provenance_id": "prov_257059ffb8fc5861"
}
```

**`GET /v1/districts/in-mh-pune/reservoirs`** — the honesty flag leads:

```json
{ "attributed_to_district": false, "scope": "state:Maharashtra",
  "note": "REGIONAL CONTEXT — NOT a fact about this district. …",
  "why_not_district_attributed": "… would itself be a value-reallocating crosswalk (measured → estimated, M7) … refused until the reservoir→district crosswalk is sourced (GIS; DR-0003)." }
```

**`GET /v1/datasets`** — the three pinned Dataset/integration Versions (from the set manifest), each with its
content fingerprint, vintage, source register ids, and `is_publishable: false`.

**`GET /v1/health`** — status `ok`, `manifest_id`, `source_artifact_id: snap1-094619ca795e`, the publication
block, the three Dataset Versions, and the canon/data-model/stack/builder version stamps.

**`GET /v1/districts/in-mh-mumbai` → 404** — a typed error that still names the contract, the source artifact,
and every known route.

## 6. What was reused, what is new

### 6.1 Reused unchanged

- **The B04 District Snapshot set** (`snap1-094619ca795e`) — the API's **sole** data input. It reads no
  Parquet, opens no DuckDB, and touches no Dataset Version directly. The snapshots are self-contained with
  every figure's class, provenance, Dataset Version, and publication status (D4/M3/INV-8) — so the API adds
  nothing to make a figure trustworthy; it only serves it.
- **The content-addressing discipline** — the API's ETags and `manifest_id` are computed the same way the
  pipeline mints Dataset Versions and snapshots: a sha over key-sorted content with vintage clocks excluded
  (M5). `content-address.ts` re-implements `pipeline/src/lib/hash.ts`'s algorithm (identical), kept separate
  only so the engine is liftable (see §8).
- **Zero regression:** `npm run typecheck` (pipeline) and `verify:rainfall`/`verify:reservoir` are unaffected;
  the API layer is purely additive and reads the snapshot tree read-only.

### 6.2 New components

A new `api/` tree, split on the studio's global/local spine:

- **`api/platform/`** — the **reusable, observatory-agnostic** engine (the Public Data Lab should own this):
  `content-address.ts`, `json-pointer.ts` (RFC-6901), `compile.ts` (route manifest + index compiler),
  `server.ts` (the pure Web-`Fetch` handler), `node-adapter.ts` (`FilesystemStorageAdapter` + `node:http`
  bridge). It knows nothing about districts or rainfall.
- **`api/observatory/`** — the **Water Security Atlas-specific** contribution: `snapshots.ts` (load the set),
  `manifest.ts` (API identity + the metadata echoed as headers), `routes.ts` (the endpoint → artifact map),
  `indexes.ts` (the generated indexes + faithfulness gates).
- **`api/build.ts` / `serve.ts` / `demo.ts`** — orchestration and the in-process demonstration.
- **Five `package.json` scripts** (`api:build`, `api:serve`, `api`, `api:demo`, `typecheck:api`) and
  `data/api/` in `.gitignore`. The only edits to anything pre-existing.

## 7. Why this design — measured against the brief's goals

| Goal | How it is met |
|---|---|
| **Read-only** | Only `GET`/`HEAD`; every other method → 405. No mutation surface exists. |
| **Deterministic** | The response for a route is the artifact bytes (or a fixed subtree); no per-request variation except health/search. |
| **Cacheable** | Content-addressed ETags + `Cache-Control`; conditional `If-None-Match` → **304**. Immutability makes caching correct by construction (§10). |
| **Versioned** | `/v1` contract in the path; the data version (snapshot-set id) + canon/data-model/stack stamps on every response. |
| **Reproducible** | `manifest_id` is a pure function of the artifacts (clocks excluded). Same Dataset Versions → same snapshot set → same ETags → same responses (proven, [A8]). |
| **Provenance-preserving** | Figures are copied byte-for-byte from artifacts that already carry class + `provenance_id` + citation; publication + Dataset Versions ride every response's headers (D4/INV-8). |
| **Frontend-independent** | The contract is HTTP + JSON artifacts. It is valid if the React frontend is rewritten, and equally serves AI assistants, external developers, downloads, and search. |

The runtime is **portable by construction**: `server.ts` is built only from Web-standard `Request`/`Response`
/`Headers`/`URL` + a `StorageAdapter`, so the identical handler deploys to a **Cloudflare Worker** unchanged
(`technology.md` §3, WinterCG). The `FilesystemStorageAdapter` swaps for an S3-compatible **R2** adapter with
no change to the handler (§9) — the storage seam the Director named.

## 8. How it supports future observatories

The engine is the third domain-neutral pattern this observatory has produced (after the ingestion engine and
the cross-dataset composition). Its promotion is proposed in **`decisions/0005-observatory-api.md`**. A second
observatory serves itself through the same engine by supplying, at build time, only:

1. **route drafts** — `{ path, strategy, storage_key?, pointer?, cache }`, one per concrete endpoint;
2. **generated index bodies** — its discovery/search/registry artifacts;
3. **`ApiMeta`** — the opaque header bag (its source-artifact id, publication status, version stamps).

It writes **no engine code**. This is `architecture.md`'s spine made operational: the *grammar* (how an
observatory is served) is global; the *composition* (which artifacts, which routes) is local. Per X3/X4 and
T6, the engine stays in `api/platform/` — local — until that second observatory needs it, at which point it
is promoted to `../public-data-lab/` by the Decision Record. Promoting speculatively would be *"scope creep
wearing an org chart."*

## 9. Validation (`npm run api:demo` — 13/13 checks, no network)

The demo drives the Fetch handler in-process (exactly as a Worker would) and checks each claim against the
source artifacts:

- **[A1] Serves the artifact byte-for-byte** — `GET /v1/districts/in-mh-pune` (121,784 bytes) is *identical*
  to `snapshots/…/in-mh-pune.json`.
- **[A2] No computation, provenance intact** — `…/rainfall` equals the snapshot's `/indicators` exactly; the
  atom `5.702205 mm · class 'estimated' · prov_257059ffb8fc5861` is byte-identical to the snapshot's.
- **[A3] Honesty** — `…/reservoirs` is `attributed_to_district: false` (INV-6).
- **[A4] Publication + Dataset Versions visible** — `X-WSA-Publication: blocked (INV-8)`;
  `X-WSA-Dataset-Versions` lists all three pinned versions; `/datasets` = the manifest's `inputs`.
- **[A5] Cacheable** — `If-None-Match` → **304**.
- **[A6/A7] Negotiation, read-only** — `/v2/...` → 404 (names supported versions); `Accept: text/html` → 406;
  `POST` → 405.
- **[A8] Reproducible** — recomputing the content fingerprint matches the compiled `manifest_id`
  (`v1-252f97bd11b9`).
- **[A9] Search** — `?q=pune` finds the Pune district via the prebuilt index.

## 10. Honest gaps (surfaced, per N4)

1. **Nothing is published (INV-8).** Inherited from both Dataset Versions (DR-0003 unsigned; GODL labels
   unconfirmed). The API serves the artifacts and their block, marked on every response; it publishes nothing.
2. **Provisional schema.** The response shapes mirror the B04 snapshot, which is PROVISIONAL until the Design
   Brief (Phase 4). When the Brief constrains the reader-facing fields, `/v1` is re-cut against the new
   snapshot schema (the pointers, not the engine, change).
3. **Header-carried envelope on subtree views.** A subtree (`/rainfall`) carries its per-figure class +
   provenance but not the top-level publication/version envelope — that rides the response **headers**
   uniformly. A consumer wanting the full in-body envelope fetches `/v1/districts/{id}` (whole snapshot). If a
   future need requires in-body envelopes on sub-resources, B04 should emit section artifacts at that
   granularity — an artifact change, not an API one (the honest place to add it).
4. **`/sources` & `/methodology` are projections, not the canonical registers.** They deduplicate what the
   current artifacts cite and point to `docs/source-register.md` / `docs/methodology.md` as the canonical home.
5. **Availability pointer by index.** `…/availability` resolves to `#/dimension_coverage/0`; a build gate
   asserts element 0 is the availability dimension, so a build fails loudly if the snapshot order ever changes.
6. **Local server only.** The Worker deployment (Wrangler config, R2 adapter, cache headers at the edge) is
   designed for and demonstrated in shape, but not deployed — a deploy is out of B05 scope.

## 11. Reproduce

```bash
# prerequisites — the artifacts the API serves (regenerate from real data if needed)
npm run pipeline:rainfall && npm run pipeline:reservoir && npm run integrate && npm run snapshot

npm run api:build     # compile the route manifest + indexes over snap1-094619ca795e → data/api/v1-252f97bd11b9
npm run api:demo      # drive the handler in-process; 13/13 checks
npm run api:serve     # local server (PORT=8787 default); then e.g.
#   curl -s http://localhost:8787/
#   curl -s -D - http://localhost:8787/v1/districts/in-mh-pune -o /dev/null   # see the provenance headers
#   curl -s http://localhost:8787/v1/districts/in-mh-pune/reservoirs          # attributed_to_district:false
npm run typecheck:api # clean;  npm run typecheck  → pipeline unaffected (zero regression)
```

## 12. Where each canon rule is enforced (audit map)

| Canon rule | Enforced at |
|---|---|
| **T1 / §1 / §3** static-first, compute at build, edge-served, backend only at named seams | The API computes nothing at runtime; responses are pre-existing artifacts; the handler is a WinterCG Worker. |
| **§3 / §9** Web-standard runtime, R2 as artifact home | `server.ts` uses only Web APIs; `StorageAdapter` = fs today, R2 later, no handler change. |
| **§10** caching by immutability | Content-addressed ETags + conditional 304; a re-mint is a new set id, not a mutation. |
| **P3 / D4 / M3** provenance & class carried to the reader, non-strippable | Figures copied byte-for-byte from artifacts that carry them; publication + Dataset Versions on every response's headers. |
| **P4** four-class uncertainty visible | `uncertainty_class` travels on every observation, unchanged from the snapshot. |
| **M5** two clocks | Vintage is carried (`meta.vintage`, `X-WSA-Content-Fingerprint`) but excluded from ETags/`manifest_id`. |
| **M4 / P9 / INV-7 / T5** change mints, deterministic, reproducible | `manifest_id` is a pure function of the artifacts; determinism gate; [A8]. |
| **INV-6** no silent spatial lie | `/reservoirs` stays regional (`attributed_to_district:false`); build gate `G-HONEST`. |
| **INV-8** license/publication gate | `is_publishable:false` inherited and surfaced on every response; gate `G-PUB`. |
| **`architecture.md` X3/X4/X6 · T6/T7** keep local until a second need; standardize; no reinvention | Engine kept in `api/platform/`, promotion proposed by DR, not taken here. |

---

*End of B05. The observatory now has a canonical runtime interface: a read-only, versioned, cacheable API that
resolves every request to an existing Publication Artifact and returns it with provenance, uncertainty, and
Dataset Versions intact — computing nothing, duplicating nothing, publishing nothing. The reusable engine is
ready to promote to the Platform when a second observatory needs it (`decisions/0005-observatory-api.md`).*

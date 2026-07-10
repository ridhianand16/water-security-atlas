# `api/platform/` — the reusable read-only Observatory API engine

**This module is observatory-agnostic.** It knows nothing about districts, rainfall, reservoirs, or the
Water Security Atlas. It is the *reusable API infrastructure* the session brief assigns to the **Public
Data Lab** (the Platform), kept here — locally — until a **second** observatory needs it, at which point it
is promoted to `../public-data-lab/` by Decision Record (*"keep it local until a second observatory actually
needs it"* — `architecture.md` X3/X4; `technology.md` T6). Promotion is proposed in
[`decisions/0005-observatory-api.md`](../../decisions/0005-observatory-api.md).

## What it is (and what it is deliberately not)

A machine that **resolves a request to an existing immutable Publication Artifact and returns it with the
right HTTP headers.** It obeys the architecture the Product Director fixed:

```text
Dataset Versions → Publication Artifacts → API → Reader
```

The API adds **no new representation of the data**. It never re-serializes a District Snapshot into a second
shape. Its only build output is small, API-specific **metadata** that no artifact already provides — a route
manifest, a discovery index, a search index, reference registries. At runtime it reads the real, immutable
artifacts through a `StorageAdapter` and returns them (or a declared subtree of one) verbatim. Runtime does
only: **routing · loading · serialization · caching · version negotiation · error handling.** No computation,
no database, no runtime join, no DuckDB.

## The files

| File | Runs at | Depends on | Job |
|---|---|---|---|
| `content-address.ts` | **build** | `node:crypto` | Deterministic ETags / manifest fingerprint; excludes vintage clocks (M5). |
| `json-pointer.ts` | build + runtime | none | RFC-6901 subtree selection — the weakest possible "shaping", pure, no domain logic. |
| `compile.ts` | **build** | `content-address`, `json-pointer` | Route drafts + index bodies → an immutable, content-addressed **route manifest** (+ the index files). |
| `server.ts` | **runtime** | **Web APIs + StorageAdapter** | `(Request) => Promise<Response>`. Portable to a Cloudflare Worker unchanged. No crypto, no fs, no DuckDB. |
| `node-adapter.ts` | build / local | `node:http`, `node:fs` | `FilesystemStorageAdapter` (R2 later), manifest loader, `node:http` ⇄ Fetch bridge. Dropped on the edge. |

## The five resolve strategies

Every route names one; each is a lookup/return, none derives a datum:

- **`artifact`** — read a Publication Artifact and return it **byte-for-byte** (e.g. a District Snapshot).
- **`artifact-view`** — read an artifact and return a **static JSON-Pointer subtree** of it (declared at build in the observatory's route map; values unaltered; the publication/version context rides on the response headers).
- **`index`** — return a small API-specific index artifact (discovery `/`, reference registries).
- **`search`** — return a prebuilt search index, filtered by `?q=` (technology.md §6, the one search seam).
- **`health`** — operational liveness merged onto the manifest summary (no artifact, not cached).

## The contract, for a second observatory

At build time the observatory supplies:

1. **route drafts** — one per concrete endpoint: `{ path, strategy, storage_key?, pointer?, cache, ... }`.
   Every route names an *existing* artifact (or a generated index); the router is an exact-path lookup, so
   there is no runtime parameter logic.
2. **generated index bodies** — the discovery/search/reference artifacts (the only new files the API emits).
3. **`ApiMeta`** — an opaque bag echoed on every response as headers: the source-artifact id + fingerprint,
   publication status (INV-8), pinned Dataset-Version ids, and canon/data-model/stack version stamps.

The engine performs **no** analytical work. It reads artifacts, selects a declared subtree, and hashes for
ETags — nothing else. Keeping the observatory's route map declarative (pointers, not code) is what keeps
provenance, uncertainty class, and Dataset Versions intact end to end.

## Promotion note

At promotion, `content-address.ts` consolidates with the ingestion engine's `pipeline/src/lib/hash.ts` into
one studio-wide content-address primitive (the algorithms are already identical, duplicated here only to
keep this module liftable). Nothing else in this folder reaches into the observatory.

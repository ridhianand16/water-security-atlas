/**
 * platform/types.ts — the generic, observatory-AGNOSTIC contract of the read-only Observatory API engine.
 *
 * These types know nothing about districts, rainfall, reservoirs, or the Water Security Atlas. They
 * describe a machine that RESOLVES a request to an EXISTING immutable Publication Artifact and returns it
 * with the right HTTP headers. This is the reusable infrastructure the Public Data Lab should own (session
 * brief); the Water Security Atlas supplies only the route map and its metadata.
 *
 * The architecture the Product Director fixed (and this engine obeys):
 *
 *     Dataset Versions → Publication Artifacts → API → Reader
 *
 * The API adds NO new representation of the data. It never re-serializes a District Snapshot into a second
 * shape. It emits ONLY small, API-specific metadata that no artifact already provides — a route manifest,
 * a discovery index, a search index, reference indexes — and at runtime it reads the real, immutable
 * artifacts through a storage adapter and returns them (or a declared subtree of one) verbatim.
 *
 * Runtime responsibilities, and nothing else (session brief): routing · loading · serialization · caching
 * · version negotiation · error handling. No computation, no database, no runtime join, no DuckDB.
 */

/** How the runtime turns a route into a response. Each is a lookup/return; none derives a datum. */
export type ResolveStrategy =
  | 'artifact' // read an existing Publication Artifact via the storage adapter, return it verbatim
  | 'artifact-view' // read an artifact, return a STATIC JSON-Pointer subtree of it (pure selection, declared at build)
  | 'index' // return a small API-specific index artifact (discovery / reference registries)
  | 'search' // return a prebuilt search index, filtered by ?q= (technology.md §6 — the one search seam)
  | 'health'; // operational liveness merged onto the manifest summary (no artifact; not cached)

/** How a route may be cached. */
export type CachePolicy = 'immutable' | 'revalidate' | 'no-store';

/**
 * One route. A concrete, fully-resolved path (e.g. `/v1/districts/in-mh-pune`) — there is no runtime
 * parameter logic; every endpoint instance is its own route entry, so the router is an exact-path lookup.
 * The observatory decides, at build, which existing artifact (and which subtree) a route resolves to; the
 * runtime just applies that decision.
 */
export type RouteDef = {
  path: string;
  strategy: ResolveStrategy;
  /** Storage key of the artifact to read (for `artifact`, `artifact-view`, `index`, `search`). */
  storage_key?: string;
  /** RFC-6901 JSON Pointer selecting a subtree (for `artifact-view`). Empty string = whole document. */
  pointer?: string;
  /** Content identity (ETag) of exactly what this route returns — precomputed at build, excludes vintage clocks. */
  etag?: string;
  cache: CachePolicy;
  max_age_seconds: number;
  content_type: string; // 'application/json'
  title: string;
  description: string;
};

/**
 * Opaque, observatory-supplied metadata echoed on every response (headers + discovery index). The engine
 * imposes NO observatory-specific fields — a second observatory carries its own. WSA fills this from the
 * snapshot-set manifest: the source-artifact id + fingerprint, publication status (INV-8), pinned Dataset
 * Version ids, and canon/data-model/stack version stamps.
 */
export type ApiMeta = {
  api_version: string; // 'v1' — response-grammar (contract) version, in the URL prefix
  observatory: string; // 'water-security-atlas'
  title: string;
  source_artifact: string; // human name of the publication artifact set the API serves
  source_artifact_id: string; // the snapshot-set id 'snap1-…' (deterministic from Dataset Versions)
  source_content_fingerprint: string;
  vintage: string | null; // M5 clock-2 — build vintage of the source artifact; excluded from ETags
  publication: { is_publishable: boolean; block_reason?: string; note?: string }; // INV-8, visible at the HTTP layer
  dataset_versions: { role: string; name: string; version_id: string; content_fingerprint: string }[];
  version_stamps: Record<string, string>; // canon_version, data_model_version, stack_version, …
  headers?: Record<string, string>; // extra headers on every response (e.g. X-WSA-Publication)
};

/** The route manifest — the ONLY primary output of the API build. Pure routing/metadata; no data payload. */
export type RouteManifest = {
  manifest_schema: string; // 'pdl-api-routes/v1'
  manifest_id: string; // content-addressed '<apiVersion>-<sha[:12]>' — a pure function of routes + meta
  compiler_version: string; // the API compiler's own version (bumping it re-mints, mirroring T8)
  content_fingerprint: string; // sha over routes (path+strategy+etag+pointer) + meta, clocks excluded
  compiled_at: string; // wall-clock vintage of the compile — NOT part of content_fingerprint (M5)
  meta: ApiMeta;
  routes: RouteDef[];
};

/**
 * Read-only storage of immutable artifacts. Filesystem today; an R2 (S3-compatible) adapter later, with no
 * change to the runtime (technology.md §9, R2 as the artifact home). Keys are storage-relative paths.
 */
export interface StorageAdapter {
  read(key: string): Promise<string>; // UTF-8 text of the artifact; rejects if the key is absent
}

/** A loaded API: the route manifest, the storage adapter, and a fast path→route index. */
export type LoadedApi = {
  manifest: RouteManifest;
  adapter: StorageAdapter;
  routes: Map<string, RouteDef>;
};

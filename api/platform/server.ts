/**
 * platform/server.ts — the generic RUNTIME. A pure Web-`Fetch` request handler. Observatory-agnostic.
 *
 * `createHandler(api)` returns `(Request) => Promise<Response>` built ONLY from Web-standard APIs (Request,
 * Response, URL, Headers) plus a `StorageAdapter` — so the exact same handler runs locally on Node ≥ 18
 * and, unchanged, on a Cloudflare Worker (technology.md §3, WinterCG-portable). It imports no Node built-ins,
 * no crypto, no filesystem, and NEVER touches DuckDB.
 *
 * It resolves a request to an EXISTING immutable Publication Artifact and returns it with HTTP headers.
 * Six responsibilities, nothing else (session brief): routing · loading · serialization · caching · version
 * negotiation · error handling. The only routes with any runtime behaviour are `search` (substring filter
 * over a prebuilt index — technology.md §6) and `health` (liveness) — neither derives a datum.
 */
import { resolvePointer } from './json-pointer.ts';
import type { ApiMeta, CachePolicy, LoadedApi, RouteDef } from './types.ts';

const bootedAt = Date.now();

export function createHandler(api: LoadedApi): (req: Request) => Promise<Response> {
  const { manifest, adapter, routes } = api;
  const meta = manifest.meta;

  return async function handle(req: Request): Promise<Response> {
    if (req.method !== 'GET' && req.method !== 'HEAD')
      return errorResponse(405, 'method_not_allowed', `The Observatory API is read-only; ${req.method} is not allowed.`, meta, { Allow: 'GET, HEAD' });

    const url = new URL(req.url);
    const path = normalize(url.pathname);

    if (!acceptsJson(req.headers.get('accept')))
      return errorResponse(406, 'not_acceptable', 'This API serves application/json only.', meta);

    const route = routes.get(path);
    if (!route) return notFound(path, url, meta, [...routes.keys()]);

    switch (route.strategy) {
      case 'health':
        return jsonResponse(200, healthBody(manifest, routes.size), meta, req, { cache: 'no-store', etag: null });

      case 'search': {
        const indexText = await adapter.read(route.storage_key!);
        return jsonResponse(200, searchBody(indexText, url.searchParams.get('q')), meta, req, { cache: 'no-store', etag: null });
      }

      case 'index': {
        // A small API-specific index artifact — served verbatim, content-addressed.
        if (notModified(req, route.etag)) return notModifiedResponse(route, meta);
        const text = await adapter.read(route.storage_key!);
        return rawResponse(200, text, meta, req, route);
      }

      case 'artifact': {
        // The real Publication Artifact, returned byte-for-byte. No reshaping.
        if (notModified(req, route.etag)) return notModifiedResponse(route, meta);
        const text = await adapter.read(route.storage_key!);
        return rawResponse(200, text, meta, req, route, { 'X-Artifact-Key': route.storage_key! });
      }

      case 'artifact-view': {
        // A STATIC subtree of a Publication Artifact (declared pointer). Pure selection; values unaltered.
        if (notModified(req, route.etag)) return notModifiedResponse(route, meta);
        const parsed = JSON.parse(await adapter.read(route.storage_key!));
        const subtree = resolvePointer(parsed, route.pointer ?? '');
        return jsonResponse(200, subtree, meta, req, { cache: route.cache, etag: route.etag ?? null, maxAge: route.max_age_seconds }, {
          'X-Artifact-Key': route.storage_key!,
          'X-Artifact-Pointer': route.pointer ?? '',
        });
      }
    }
  };
}

// ── request helpers ─────────────────────────────────────────────────────────────────────

function normalize(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.replace(/\/+$/, '');
  return pathname || '/';
}

function acceptsJson(accept: string | null): boolean {
  if (!accept) return true;
  return accept.split(',').some((part) => {
    const type = part.split(';')[0]!.trim().toLowerCase();
    return type === '*/*' || type === 'application/*' || type === 'application/json';
  });
}

function notModified(req: Request, etag?: string): boolean {
  const inm = req.headers.get('if-none-match');
  if (!inm || !etag) return false;
  const strip = (t: string) => t.trim().replace(/^W\//, '');
  return inm.trim() === '*' || inm.split(',').some((t) => strip(t) === strip(etag));
}

// ── response helpers ────────────────────────────────────────────────────────────────────

function cacheControl(cache: CachePolicy, maxAge: number): string {
  if (cache === 'no-store') return 'no-store';
  if (cache === 'immutable') return `public, max-age=${maxAge}, immutable`;
  return `public, max-age=${maxAge}`; // revalidate — pair with ETag
}

/** Headers on EVERY response: version negotiation + provenance/publication visibility + observatory headers. */
function baseHeaders(meta: ApiMeta): Record<string, string> {
  return { 'X-API-Version': meta.api_version, 'X-Observatory': meta.observatory, Date: new Date().toUTCString(), ...(meta.headers ?? {}) };
}

/** Return a stored artifact's bytes verbatim (no re-serialization). */
function rawResponse(status: number, text: string, meta: ApiMeta, req: Request, route: RouteDef, extra: Record<string, string> = {}): Response {
  const headers: Record<string, string> = {
    'Content-Type': `${route.content_type}; charset=utf-8`,
    'Cache-Control': cacheControl(route.cache, route.max_age_seconds),
    Vary: 'Accept',
    ...baseHeaders(meta),
    ...extra,
  };
  if (route.etag) headers['ETag'] = route.etag;
  return new Response(req.method === 'HEAD' ? null : text, { status, headers });
}

function jsonResponse(
  status: number,
  body: unknown,
  meta: ApiMeta,
  req: Request,
  opts: { cache: CachePolicy; etag: string | null; maxAge?: number },
  extra: Record<string, string> = {},
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl(opts.cache, opts.maxAge ?? 0),
    Vary: 'Accept',
    ...baseHeaders(meta),
    ...extra,
  };
  if (opts.etag) headers['ETag'] = opts.etag;
  return new Response(req.method === 'HEAD' ? null : JSON.stringify(body, null, 2) + '\n', { status, headers });
}

function notModifiedResponse(route: RouteDef, meta: ApiMeta): Response {
  return new Response(null, {
    status: 304,
    headers: { ETag: route.etag!, 'Cache-Control': cacheControl(route.cache, route.max_age_seconds), Vary: 'Accept', ...baseHeaders(meta) },
  });
}

/** Liveness merged onto the manifest summary — operational, not business logic. */
function healthBody(manifest: LoadedApi['manifest'], routeCount: number): unknown {
  const m = manifest.meta;
  return {
    status: 'ok',
    uptime_seconds: Math.round((Date.now() - bootedAt) / 1000),
    served_at: new Date().toISOString(),
    api_version: m.api_version,
    observatory: m.observatory,
    manifest_id: manifest.manifest_id,
    compiler_version: manifest.compiler_version,
    source_artifact: m.source_artifact,
    source_artifact_id: m.source_artifact_id,
    source_content_fingerprint: m.source_content_fingerprint,
    vintage: m.vintage,
    publication: m.publication,
    dataset_versions: m.dataset_versions,
    version_stamps: m.version_stamps,
    route_count: routeCount,
  };
}

/** Filter a prebuilt search index by case-insensitive substring over `doc.text`. No datum is derived. */
function searchBody(indexText: string, q: string | null): unknown {
  const parsed = JSON.parse(indexText) as { meta?: unknown; docs?: { text?: string }[] };
  const docs = parsed.docs ?? [];
  const needle = (q ?? '').trim().toLowerCase();
  const results = needle ? docs.filter((d) => (d.text ?? '').toLowerCase().includes(needle)) : [];
  return { meta: parsed.meta, query: q ?? '', count: results.length, results };
}

// ── errors ──────────────────────────────────────────────────────────────────────────────

function notFound(path: string, url: URL, meta: ApiMeta, known: string[]): Response {
  const m = path.match(/^\/(v\d+)\b/);
  const requestedVersion = m?.[1];
  const message =
    requestedVersion && requestedVersion !== meta.api_version
      ? `Unknown API version '${requestedVersion}'. Supported: ${meta.api_version}. See / for the endpoint index.`
      : `No such resource: ${path}. See / for the endpoint index.`;
  return errorResponse(404, 'not_found', message, meta, {}, { self: url.pathname, index: '/', supported_versions: [meta.api_version], known_resources: known });
}

function errorResponse(status: number, code: string, message: string, meta: ApiMeta, extraHeaders: Record<string, string> = {}, links?: unknown): Response {
  const body = {
    error: { status, code, message },
    meta: { api_version: meta.api_version, observatory: meta.observatory, source_artifact_id: meta.source_artifact_id },
    links: links ?? { index: '/' },
  };
  return new Response(JSON.stringify(body, null, 2) + '\n', {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...baseHeaders(meta), ...extraHeaders },
  });
}

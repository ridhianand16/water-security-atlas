/**
 * platform/content-address.ts — deterministic content-addressing for the API bundle (BUILD-TIME ONLY).
 *
 * This is the ONE place the generic API engine hashes anything, and it runs only during `compile`
 * (a build step, in Node/CI) — NEVER at request time. The runtime server (server.ts) ships no hashing
 * and no crypto: every ETag is precomputed here and carried in the route manifest, so the request path
 * stays pure Web-standard and portable to any WinterCG runtime (a Cloudflare Worker) unchanged.
 *
 * The algorithm — sha256 over a key-sorted JSON projection — is deliberately identical to the ingestion
 * engine's `stableStringify`/`sha256Text` (pipeline/src/lib/hash.ts). It is duplicated here rather than
 * imported so this `platform/` module is self-contained and liftable to the Public Data Lab as-is
 * (the studio-wide content-address primitive is the natural consolidation point at promotion). See the
 * promotion note in ./README.md.
 *
 * Two-clock discipline (data-model.md M5), carried up to the API layer: a resource's content identity
 * (its ETag) is a pure function of its CONTENT, with volatile vintage clocks excluded — exactly as a
 * Dataset Version and a District Snapshot exclude their own build vintage from their id. So re-compiling
 * the API from the same immutable Dataset Versions reproduces byte-identical ETags even if the upstream
 * snapshot was re-minted at a different wall-clock time.
 */
import { createHash } from 'node:crypto';

/** Field names that carry a wall-clock vintage (M5 clock-2). Present in bodies, excluded from the ETag. */
export const VOLATILE_CLOCK_KEYS = new Set(['generated_at', 'build_timestamp', 'snapshot_generated_at', 'served_at']);

/** Stable, order-independent JSON: keys sorted recursively so logically-equal values serialize identically. */
export function stableStringify(value: unknown): string {
  return JSON.stringify(sortKeys(value, false));
}

/** Stable JSON with volatile vintage clocks stripped — the projection an ETag is computed over. */
export function stableContentString(value: unknown): string {
  return JSON.stringify(sortKeys(value, true));
}

function sortKeys(value: unknown, stripClocks: boolean): unknown {
  if (Array.isArray(value)) return value.map((v) => sortKeys(v, stripClocks));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      if (stripClocks && VOLATILE_CLOCK_KEYS.has(k)) continue;
      out[k] = sortKeys((value as Record<string, unknown>)[k], stripClocks);
    }
    return out;
  }
  return value;
}

/** SHA-256 hex of a UTF-8 string. */
export function sha256Text(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

/**
 * The content identity (ETag) of a response body: a hash of its content with vintage clocks excluded.
 * A weak ETag is used because the byte serialization the client receives (pretty-printed, clocks present)
 * differs from the content-identity projection the tag is computed over — the tag asserts semantic
 * equivalence of the DATA, which is exactly what a consumer pinning to a Dataset Version cares about.
 */
export function etagOf(body: unknown): string {
  return 'W/"' + sha256Text(stableContentString(body)).slice(0, 16) + '"';
}

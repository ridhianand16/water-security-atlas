/**
 * hash.ts — deterministic content hashing.
 *
 * Two jobs, both load-bearing for the canon:
 *  - content-address raw snapshots and Dataset Versions so "change mints, never
 *    mutates" (M4) and provenance stays stable;
 *  - give every Observation a deterministic id derived ONLY from its identity
 *    (variable × place × period × methodology version) — never from wall-clock —
 *    so re-running the pipeline on the same inputs yields byte-identical rows (INV-7/T5).
 */
import { createHash } from 'node:crypto';

/** SHA-256 hex of raw bytes (Stage 0 raw-snapshot content address). */
export function sha256Bytes(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** SHA-256 hex of a UTF-8 string. */
export function sha256Text(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

/**
 * Stable, order-independent JSON stringify: object keys are sorted recursively so
 * two logically-equal values always serialize identically. Used to content-address
 * structured artifacts (manifests, the Dataset Version fingerprint).
 */
export function stableStringify(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      out[k] = sortKeys((value as Record<string, unknown>)[k]);
    }
    return out;
  }
  return value;
}

/**
 * Deterministic Observation id: a short, stable hash of the identity tuple.
 * data-model.md, Observation identity: (Variable, spatial unit @ vintage, Time Period)
 * within one Dataset Version. We include the methodology version because a method
 * change is a new derivation (a new figure), not a mutation of the old one.
 */
export function observationId(parts: {
  variable_name: string;
  place_id: string;
  boundary_vintage: string;
  reference_period_type: string;
  reference_period_start: string;
  reference_period_end: string;
  methodology_version: string;
}): string {
  const key = [
    parts.variable_name,
    parts.place_id,
    parts.boundary_vintage,
    parts.reference_period_type,
    parts.reference_period_start,
    parts.reference_period_end,
    parts.methodology_version,
  ].join('|');
  return 'obs_' + sha256Text(key).slice(0, 24);
}

/** Deterministic short hash for provenance / crosswalk ids. */
export function shortHash(text: string, prefix: string): string {
  return prefix + '_' + sha256Text(text).slice(0, 16);
}

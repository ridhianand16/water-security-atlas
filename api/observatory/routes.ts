/**
 * observatory/routes.ts — the Water Security Atlas endpoint → artifact MAP (observatory-local resource mapping).
 *
 * This is where the observatory decides which existing Publication Artifact (and which subtree of it) each
 * endpoint resolves to. It writes NO data — it names artifacts and JSON Pointers. The generic engine applies
 * this map; it never learns what "rainfall" or "reservoirs" mean. The domain knowledge lives here, as data:
 *
 *   /v1/districts/{id}            → the whole District Snapshot artifact           (strategy: artifact)
 *   /v1/districts/{id}/rainfall   → that snapshot # /indicators                    (strategy: artifact-view)
 *   /v1/districts/{id}/reservoirs → that snapshot # /regional_context              (artifact-view; NOT district-attributed)
 *   /v1/districts/{id}/availability → that snapshot # /dimension_coverage/0        (artifact-view; the availability dimension)
 *   /v1/districts                 → the set manifest # /districts                  (artifact-view)
 *   /v1/datasets                  → the set manifest # /inputs (pinned Dataset Versions)
 *   /v1/snapshot-set              → the whole set manifest                         (artifact)
 *   /v1/sources, /v1/methodology  → generated reference registries                 (index)
 *   /v1/search                    → generated search index, filtered on ?q=        (search)
 *   / , /v1                       → generated discovery index                      (index)
 *   /v1/health                    → runtime liveness                              (health)
 */
import type { RouteDraft } from '../platform/compile.ts';
import type { SnapshotSet } from './snapshots.ts';

export const GENERATED = {
  endpointIndex: 'endpoint-index.json',
  searchIndex: 'search-index.json',
  sourcesIndex: 'sources-index.json',
  methodologyIndex: 'methodology-index.json',
} as const;

/** Storage keys (relative to the `data/` storage root) of the snapshot artifacts this API serves. */
export function snapshotKeys(set: SnapshotSet): { base: string; manifest: string; district: (placeId: string) => string } {
  const base = `snapshots/${set.manifest.snapshot_set}/${set.manifest.snapshot_set_id}`;
  return {
    base,
    manifest: `${base}/snapshot-set-manifest.json`,
    district: (placeId: string) => `${base}/${placeId}.json`,
  };
}

const REVALIDATE = { cache: 'revalidate' as const, max_age_seconds: 300, content_type: 'application/json' };

/** Build the full route map from the loaded snapshot set. */
export function buildRoutes(set: SnapshotSet): RouteDraft[] {
  const keys = snapshotKeys(set);
  const routes: RouteDraft[] = [];

  // ── discovery + operational ──────────────────────────────────────────────────────────
  routes.push({ path: '/', strategy: 'index', storage_key: GENERATED.endpointIndex, ...REVALIDATE, title: 'API index', description: 'Endpoint discovery, pinned Dataset Versions, and documentation links.' });
  routes.push({ path: '/v1', strategy: 'index', storage_key: GENERATED.endpointIndex, ...REVALIDATE, title: 'API index (v1)', description: 'Same discovery document, scoped to the v1 contract.' });
  routes.push({ path: '/v1/health', strategy: 'health', cache: 'no-store', max_age_seconds: 0, content_type: 'application/json', title: 'Health', description: 'Liveness + the loaded artifact set, its fingerprint, publication status, and version stamps.' });

  // ── observatory-wide reference (served from existing artifacts / generated registries) ──
  routes.push({ path: '/v1/snapshot-set', strategy: 'artifact', storage_key: keys.manifest, ...REVALIDATE, title: 'Snapshot set manifest', description: 'The immutable publication-artifact set: pinned inputs, districts, publication block, versions — served verbatim.' });
  routes.push({ path: '/v1/datasets', strategy: 'artifact-view', storage_key: keys.manifest, pointer: '/inputs', ...REVALIDATE, title: 'Datasets', description: 'The pinned, immutable Dataset/integration Versions the artifacts are a pure function of (from the set manifest).' });
  routes.push({ path: '/v1/districts', strategy: 'artifact-view', storage_key: keys.manifest, pointer: '/districts', ...REVALIDATE, title: 'Districts', description: 'The district index (place_id, name) from the set manifest.' });
  routes.push({ path: '/v1/sources', strategy: 'index', storage_key: GENERATED.sourcesIndex, ...REVALIDATE, title: 'Sources', description: 'The deduplicated Source Register references cited by the current artifacts (canonical home: docs/source-register.md).' });
  routes.push({ path: '/v1/methodology', strategy: 'index', storage_key: GENERATED.methodologyIndex, ...REVALIDATE, title: 'Methodology', description: 'The methodologies the figures were derived under, and the documents that define them.' });
  routes.push({ path: '/v1/search', strategy: 'search', storage_key: GENERATED.searchIndex, cache: 'no-store', max_age_seconds: 0, content_type: 'application/json', title: 'Search', description: 'Substring search over a prebuilt index of districts, indicators, datasets, and sources. Use ?q=.' });

  // ── per-district (each a pointer into that district's immutable snapshot artifact) ──────
  for (const d of set.districts) {
    const id = d.district.place_id;
    const key = keys.district(id);
    routes.push({ path: `/v1/districts/${id}`, strategy: 'artifact', storage_key: key, ...REVALIDATE, title: `District — ${d.district.name}`, description: 'The complete District Snapshot, served verbatim (identity, dimensions, indicators, regional context, provenance, gaps).' });
    routes.push({ path: `/v1/districts/${id}/rainfall`, strategy: 'artifact-view', storage_key: key, pointer: '/indicators', ...REVALIDATE, title: `Rainfall — ${d.district.name}`, description: 'District-resolved rainfall indicator(s): series, observations, coverage, crosswalk, provenance (estimated, M7).' });
    routes.push({ path: `/v1/districts/${id}/reservoirs`, strategy: 'artifact-view', storage_key: key, pointer: '/regional_context', ...REVALIDATE, title: `Reservoirs (regional) — ${d.district.name}`, description: 'STATE-scale reservoir context — attributed_to_district:false. Reservoirs are NOT a fact about this district (INV-6).' });
    routes.push({ path: `/v1/districts/${id}/availability`, strategy: 'artifact-view', storage_key: key, pointer: '/dimension_coverage/0', ...REVALIDATE, title: `Availability — ${d.district.name}`, description: 'The availability dimension status; district-resolved via rainfall, with reservoirs as regional context.' });
  }

  return routes;
}

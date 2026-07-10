/**
 * observatory/manifest.ts — the Water Security Atlas API identity + the metadata echoed on every response.
 *
 * This is observatory-LOCAL: it is the WSA's contribution to the generic engine (the studio owns the engine;
 * the observatory owns its route map + metadata — session brief). Everything here is read straight from the
 * immutable snapshot-set manifest; nothing is invented. The publication block (INV-8) and the pinned Dataset
 * Version ids are lifted onto the response headers so a consumer sees them without opening the body.
 */
import type { ApiMeta } from '../platform/types.ts';
import type { SnapshotSetManifest } from './snapshots.ts';

export const API_VERSION = 'v1';
export const OBSERVATORY = 'water-security-atlas';
export const API_TITLE = 'Water Security Atlas — Observatory API';
export const COMPILER_VERSION = 'wsa-api-v0.1.0';

/** The canonical publication artifact set the API serves (B04 District Snapshots). */
export const SOURCE_ARTIFACT = 'district-availability snapshot set (B04 District Snapshots)';

/** Build the `ApiMeta` from the snapshot-set manifest. Pure projection — no new facts. */
export function buildApiMeta(m: SnapshotSetManifest): ApiMeta {
  const datasetVersions = m.inputs.map((i) => ({ role: i.role, name: i.name, version_id: i.version_id, content_fingerprint: i.content_fingerprint }));
  return {
    api_version: API_VERSION,
    observatory: OBSERVATORY,
    title: API_TITLE,
    source_artifact: SOURCE_ARTIFACT,
    source_artifact_id: m.snapshot_set_id,
    source_content_fingerprint: m.content_fingerprint,
    vintage: m.build_timestamp, // M5 clock-2 — carried, excluded from ETags
    publication: {
      is_publishable: m.is_publishable,
      block_reason: m.publication_block_reason,
      note: m.schema_status,
    },
    dataset_versions: datasetVersions,
    version_stamps: {
      canon_version: m.canon_version,
      data_model_version: m.data_model_version,
      stack_version: m.stack_version,
      builder_methodology_version: m.builder_methodology_version,
      snapshot_schema: m.snapshot_schema,
    },
    // Surfaced at the HTTP layer so provenance/publication is visible without parsing a body (D4/INV-8).
    headers: {
      'X-WSA-Snapshot-Set': m.snapshot_set_id,
      'X-WSA-Content-Fingerprint': m.content_fingerprint.slice(0, 16),
      'X-WSA-Publication': m.is_publishable ? 'publishable' : 'blocked (INV-8)',
      'X-WSA-Dataset-Versions': m.inputs.map((i) => i.version_id).join(','),
      'X-WSA-Canon-Version': m.canon_version,
      'X-WSA-Data-Model-Version': m.data_model_version,
      'X-WSA-Stack-Version': m.stack_version.split(' ')[0]!, // keep the header value short + single-line
    },
  };
}

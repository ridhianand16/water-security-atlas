/**
 * observatory/snapshots.ts — load the immutable District Snapshot set (the API's SOLE input).
 *
 * The Water Security Atlas API is compiled from EXACTLY ONE publication artifact: the B04 District
 * Snapshot set (`data/snapshots/district-availability/<setId>/`). It reads no Parquet, opens no DuckDB,
 * and touches no Dataset Version directly — the snapshot set is already the "single contract between the
 * backend and every consumer" (docs/snapshot-strategy.md §1), self-contained with every figure's
 * provenance, uncertainty class, Dataset Version, and publication status. Loading it here is the only
 * place the API layer reads the filesystem for observatory data; the rest is pure projection.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { DistrictSnapshot } from '../../pipeline/src/snapshot/types.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(HERE, '../..'); // api/observatory -> repo root
const SNAPSHOT_ROOT = resolve(REPO_ROOT, 'data/snapshots/district-availability');

/** One pinned immutable input (Dataset/integration Version) as recorded on the snapshot-set manifest. */
export type SnapshotInput = {
  role: string;
  kind: 'dataset-version' | 'integration-version';
  name: string;
  version_id: string;
  content_fingerprint: string;
  vintage_retrieved_at: string | null;
  source_register_ids: string[];
  is_publishable: boolean;
  district_resolved: boolean;
};

/** The snapshot-set manifest (mint.ts output). */
export type SnapshotSetManifest = {
  snapshot_set: string;
  snapshot_set_id: string;
  snapshot_schema: string;
  content_fingerprint: string;
  build_timestamp: string;
  builder_methodology_version: string;
  canon_version: string;
  data_model_version: string;
  stack_version: string;
  inputs: SnapshotInput[];
  districts: { place_id: string; name: string; file: string }[];
  is_publishable: boolean;
  publication_block_reason: string;
  schema_status: string;
};

export type SnapshotSet = {
  dir: string;
  manifest: SnapshotSetManifest;
  /** District snapshots, keyed by place_id, in manifest order. */
  districts: DistrictSnapshot[];
};

/** Resolve the newest (mtime) minted snapshot-set directory. A re-mint mints a NEW dir (M4); we serve the latest. */
export function latestSnapshotSetDir(): string {
  let dirs: string[];
  try {
    dirs = readdirSync(SNAPSHOT_ROOT).filter((d) => d.startsWith('snap1-'));
  } catch {
    throw new Error(
      `No snapshot set found under ${SNAPSHOT_ROOT}. Run \`npm run snapshot\` first (it needs the two pipelines + the integration).`,
    );
  }
  if (dirs.length === 0) throw new Error(`No snap1-* snapshot set under ${SNAPSHOT_ROOT}. Run \`npm run snapshot\`.`);
  const withTime = dirs.map((d) => ({ d, t: statSync(join(SNAPSHOT_ROOT, d)).mtimeMs })).sort((a, b) => b.t - a.t);
  return join(SNAPSHOT_ROOT, withTime[0]!.d);
}

/** Load the latest immutable snapshot set into memory (manifest + every district snapshot). */
export function loadSnapshotSet(dir = latestSnapshotSetDir()): SnapshotSet {
  const manifest = JSON.parse(readFileSync(join(dir, 'snapshot-set-manifest.json'), 'utf8')) as SnapshotSetManifest;
  const districts = manifest.districts.map((d) => JSON.parse(readFileSync(join(dir, d.file), 'utf8')) as DistrictSnapshot);
  return { dir, manifest, districts };
}

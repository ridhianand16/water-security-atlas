/**
 * Stage 0 — ACQUIRE & RAW-SNAPSHOT (build-pipeline.md §3, Stage 0). DATASET-NEUTRAL ENGINE.
 *
 * Capture the upstream publication exactly as published, immutably and dated, before we
 * touch it (the memory duty — Charter §5; Principle 9). Real HTTPS acquisition from the
 * data.gov.in GODL datastore over the tasks the spec declares (IMD: one resource filtered
 * by district×year; CWC: one resource-per-month filtered by reservoir name).
 *
 * B02: this file used to be IMD-specific (it hardcoded the district/year loop and IMD field
 * names). It is now the generic acquisition framework — it takes an AcquisitionPlan from the
 * spec and knows nothing about rainfall or reservoirs. Everything that made B01's Stage 0
 * work — key redaction (§13), faithful byte-order-canonical NDJSON, content-addressing (M4),
 * duplicates preserved for Stage 2, snapshot-first-question-later — is preserved for both.
 */
import '../lib/env.ts'; // load .env before reading the API key from process.env
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { API_KEY_ENV, PATHS } from '../lib/canon.ts';
import { buildDatastoreUrl, fetchPage, redact, type RawRecord } from '../lib/datagovin.ts';
import { sha256Text, stableStringify } from '../lib/hash.ts';
import type { DatasetSpec } from '../lib/spec.ts';
import type { RetrievalManifest } from '../lib/types.ts';

export type AcquireResult = { snapshotPath: string; snapshotDir: string; manifest: RetrievalManifest };

export async function acquire(spec: DatasetSpec): Promise<AcquireResult> {
  const key = process.env[API_KEY_ENV];
  if (!key) {
    throw new Error(
      `Stage 0: env ${API_KEY_ENV} is not set. Provide a free data.gov.in API key ` +
        `(export ${API_KEY_ENV}=<key>). It is never written to any artifact.`
    );
  }

  const plan = spec.acquisitionPlan(key);
  const allRecords: RawRecord[] = [];
  const requestUrlsRedacted: string[] = [];

  for (const task of plan.tasks) {
    let offset = 0;
    let total = Infinity;
    let pages = 0;
    while (offset < total && pages < 20) {
      const url = buildDatastoreUrl(task.resourceId, key, task.filters, plan.pageLimit, offset);
      const page = await fetchPage(url);
      requestUrlsRedacted.push(redact(url));
      allRecords.push(...page.records);
      total = page.total;
      pages++;
      if (page.count < plan.pageLimit) break; // last page
      offset += plan.pageLimit;
    }
    console.log(`[stage0] ${task.label}: fetched ${allRecords.length} cumulative rows (total for filter=${total})`);
  }

  // Canonical order → reproducible snapshot (server order is not guaranteed).
  allRecords.sort((a, b) => stableStringify(a).localeCompare(stableStringify(b)));
  const ndjson = allRecords.map((r) => stableStringify(r)).join('\n') + '\n';
  const sha = sha256Text(ndjson);
  const dir = join(PATHS.raw, spec.sourceSlug, sha.slice(0, 12));
  mkdirSync(dir, { recursive: true });
  const snapshotPath = join(dir, 'snapshot.ndjson');
  writeFileSync(snapshotPath, ndjson);

  const manifest: RetrievalManifest = {
    source_register_id: plan.manifest.source_register_id,
    access_route_register_id: plan.manifest.access_route_register_id,
    origin: plan.manifest.origin,
    agency_label_in_data: plan.manifest.agency_label_in_data,
    resource_ids: plan.manifest.resource_ids,
    request_urls_redacted: requestUrlsRedacted,
    retrieved_at: new Date().toISOString(), // the vintage / knowledge-time clock (M5)
    as_of_scope: plan.scope,
    raw_snapshot_sha256: sha,
    raw_record_count: allRecords.length,
    license_as_observed: plan.manifest.license_as_observed,
    format: plan.manifest.format,
    byte_size: Buffer.byteLength(ndjson),
    notes: plan.manifest.notes,
  };
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`[stage0] raw snapshot ${allRecords.length} rows → ${snapshotPath} (sha ${sha.slice(0, 12)})`);
  return { snapshotPath, snapshotDir: dir, manifest };
}

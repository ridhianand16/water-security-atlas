/**
 * Stage 1 — PARSE → STAGE (build-pipeline.md §3, Stage 1; VP1 Structural). DATASET-NEUTRAL ENGINE.
 *
 * Turn the raw snapshot into faithful, typed columnar data WITHOUT reconciling or deriving —
 * a clean staging layer that still means exactly what the source said. Every staged row
 * carries its raw-snapshot lineage stamp (provenance begins here).
 *
 * VP1 (Structural) is a HARD gate (INV-7). The engine walks the NDJSON, maps each raw record
 * to a staged row via the spec, and collects the spec's structural problems; a structural drift
 * in the upstream (a changed schema) is caught HERE, loud — for any dataset. The spec owns the
 * field mapping and the checks; the engine owns the walk, the gate, and the Parquet write.
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PATHS } from '../lib/canon.ts';
import { Duck } from '../lib/duck.ts';
import type { DatasetSpec } from '../lib/spec.ts';

export type ParseResult = { stagingPath: string; rows: Record<string, unknown>[] };

export async function parse(spec: DatasetSpec, snapshotPath: string, snapshotSha: string): Promise<ParseResult> {
  const text = readFileSync(snapshotPath, 'utf8');
  const lines = text.split('\n').filter((l) => l.trim().length > 0);

  const rows: Record<string, unknown>[] = [];
  const problems: string[] = [];

  for (const [i, line] of lines.entries()) {
    let rec: Record<string, unknown>;
    try {
      rec = JSON.parse(line);
    } catch {
      problems.push(`row ${i}: unparseable JSON`);
      continue;
    }
    const row = spec.mapRow(rec, snapshotSha);
    problems.push(...spec.vp1(row, i));
    rows.push(row);
  }

  if (problems.length > 0) {
    // Fail the build loud (INV-7): structural integrity is non-negotiable.
    throw new Error(`VP1 structural validation FAILED (${problems.length}):\n  ` + problems.slice(0, 10).join('\n  '));
  }

  // ── Load into DuckDB and write the staging Parquet (durable, portable — T2) ──
  const duck = await Duck.open();
  await duck.createTable(spec.stagingTable, spec.stagingColumns, rows);
  mkdirSync(PATHS.staging, { recursive: true });
  const stagingPath = join(PATHS.staging, `${spec.stagingFilePrefix}__${snapshotSha.slice(0, 12)}.parquet`);
  await duck.copyToParquet(spec.stagingTable, stagingPath);
  await duck.close();

  console.log(`[stage1] VP1 passed. staged ${rows.length} rows → ${stagingPath}`);
  return { stagingPath, rows };
}

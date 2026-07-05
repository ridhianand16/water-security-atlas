/**
 * datasets/index.ts — the dataset registry.
 *
 * The one place that knows every dataset the observatory ingests. The engine (Stages 0→3),
 * the determinism self-test, and the demonstration query all resolve a spec by name from here,
 * so adding a third dataset is: write `datasets/<name>/spec.ts`, register it below. Nothing in
 * the engine changes.
 */
import type { DatasetSpec } from '../lib/spec.ts';
import { rainfallSpec } from './rainfall/spec.ts';
import { reservoirSpec } from './reservoir/spec.ts';

export const SPECS: Record<string, DatasetSpec> = {
  rainfall: rainfallSpec, // IMD district rainfall (B01) — dataset 'district-rainfall'
  reservoir: reservoirSpec, // CWC reservoir storage (B02) — dataset 'reservoir-storage'
};

export const DEFAULT_DATASET = 'rainfall';

/** Resolve a dataset key (CLI arg) to its spec; defaults to rainfall (B01 backwards-compat). */
export function resolveSpec(key?: string): DatasetSpec {
  const k = (key ?? DEFAULT_DATASET).toLowerCase();
  const spec = SPECS[k];
  if (!spec) throw new Error(`unknown dataset "${key}". Known: ${Object.keys(SPECS).join(', ')}`);
  return spec;
}

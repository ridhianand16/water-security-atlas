/**
 * canon.ts — the FROZEN studio canon this platform is built against.
 *
 * These are the frozen pieces of the studio canon (`../public-data-lab/studio/`) made
 * into code so no pipeline can silently contradict them (workflow O1/O2; data-model.md
 * M2 "types are global"). Nothing here is dataset-specific: every value traces to a named
 * canon document. Per-dataset configuration (sources, scope, indicators, places, gaps)
 * lives in that dataset's spec under `datasets/<name>/`, NOT here.
 *
 * B02 note: B01 mixed this frozen canon with IMD-rainfall specifics in one file. The
 * second dataset showed the seam: this file now holds only what is TRUE FOR EVERY
 * dataset; anything rainfall-shaped moved to `datasets/rainfall/spec.ts`.
 *
 * Precedence (technology.md / build-pipeline.md §0):
 *   canon → Mandate → Charter → Methodology → Design Brief → build-pipeline.md → this code.
 */

// ── Versions stamped onto every immutable Dataset Version (technology.md T8) ──────
export const CANON_VERSION = '2026-07-04'; // studio canon consolidation date
export const DATA_MODEL_VERSION = 'data-model.md@proposed-2026-07-04'; // proposed, unratified
export const STACK_VERSION = 'technology.md@proposed-2026-07-04 (node25 + @duckdb/node-api 1.5.4)';

// ── The FROZEN four-class uncertainty taxonomy (philosophy.md P4; data-model.md, frozen) ──
// N1: applied by every dataset, never added to or reinterpreted.
export const UNCERTAINTY_CLASSES = ['measured', 'estimated', 'modeled', 'projected'] as const;
export type UncertaintyClass = (typeof UNCERTAINTY_CLASSES)[number];

// ── Declared calendars (Charter §9: figures declare their calendar, never silently mixed) ──
export const CALENDARS = {
  waterYear: 'water-year-jun-may', // Charter §9: water year = June–May
  monsoon: 'monsoon-season',
  fiscalYear: 'fiscal-year-apr-mar',
  gregorianDay: 'gregorian-day',
  gregorianMonth: 'gregorian-month',
} as const;
export type Calendar = (typeof CALENDARS)[keyof typeof CALENDARS];

// ── The GLOBAL Time-Period types (data-model.md, Time Period: "period types global") ──────
// B02 revealed this: B01's Observation narrowed reference_period_type to 'day' | 'month'
// (rainfall's two grains). Reservoir storage is a STOCK read at an instant — a period type
// rainfall never needed. The honest fix is the canon's own global set of period types, which
// every dataset draws from, rather than a rainfall-shaped union. (data-model.md, Time Period.)
export const PERIOD_TYPES = ['instant', 'day', 'week', 'month', 'quarter', 'year', 'custom'] as const;
export type PeriodType = (typeof PERIOD_TYPES)[number];

// ── The design invariants the pipeline must never violate (build-pipeline.md §1) ──
// Dataset-neutral: they hold for rainfall, reservoirs, and everything after.
export const INVARIANTS = {
  INV1: 'The Observation is the atom (M1).',
  INV2: 'Provenance & uncertainty are attributes of the fact, not the display (M3/D4/T4).',
  INV3: 'Class never strengthens; a value-reallocating crosswalk degrades it measured→estimated (M3/M7).',
  INV4: 'Two clocks, always separate: reference period vs. vintage (M5).',
  INV5: 'Change mints, never mutates (M4/P9).',
  INV6: 'No silent spatial lie: cross-vintage joins need a declared Crosswalk (M7).',
  INV7: 'Determinism: a fixed raw snapshot → byte-identical Observations (T5).',
  INV8: 'License gate: unknown per-resource license blocks PUBLICATION, not build.',
} as const;

// ── Repo-relative paths (kept in one place so every dataset agrees) ───────────────
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(HERE, '../../..'); // pipeline/src/lib -> repo root
export const PATHS = {
  repoRoot: REPO_ROOT,
  raw: resolve(REPO_ROOT, 'data/raw'),
  staging: resolve(REPO_ROOT, 'data/staging'),
  datasets: resolve(REPO_ROOT, 'data/datasets'),
} as const;

// ── The shared secret env var (technology.md §13). Both datasets acquire from data.gov.in
//    with the SAME free key; it is read from env only and never written to any artifact. ──
export const API_KEY_ENV = 'DATA_GOV_IN_API_KEY';

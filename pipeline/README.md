# Water Security Atlas — ingestion platform (Stages 0–3)

One deterministic, re-runnable engine that turns **real Indian government water data** into
canonical **Observations** — each carrying its unit, uncertainty class, provenance, and two
clocks — stored as immutable **Parquet**, queried through **DuckDB**. It implements **Stages 0–3**
of [`../docs/build-pipeline.md`](../docs/build-pipeline.md) (the Data Engineer's raw→dataset half).
It builds **no** web app, **no** dashboard, **no** map.

The engine is **dataset-neutral**. Each dataset is a **spec** (a plugin) under `src/datasets/<name>/`.
Two ship today:

| Dataset | Spec | Source of truth | Grain | Class |
|---|---|---|---|---|
| `district-rainfall` (B01) | `datasets/rainfall` | **IMD** (WSA-S-04/05) via data.gov.in GODL | district (admin-2), daily + monthly | **estimated** (grid→district areal average, M7) |
| `reservoir-storage` (B02) | `datasets/reservoir` | **CWC** (WSA-S-10) via data.gov.in GODL | reservoir (point), daily instant | **measured** (gauge reading, no reallocation) |

> **How B02 validates B01.** Reservoir storage is the structural *inverse* of rainfall — a stock
> gauged at a point (measured, no crosswalk) versus a flow area-averaged onto a district
> (estimated, via a crosswalk). Building it on the **same** engine, while IMD keeps minting its
> byte-identical Dataset Version id, is the architecture test. Full write-up:
> [`../docs/migration-b01-to-b02.md`](../docs/migration-b01-to-b02.md).

> **This is a build, not a release.** Publication is gated for both datasets (DR-0003 unsigned;
> GODL per-resource license unconfirmed). Every Dataset Version is stamped `is_publishable: false`.

## Run it

```bash
npm install                                        # @duckdb/node-api + tsx
export DATA_GOV_IN_API_KEY=<your data.gov.in key>  # free at data.gov.in; never written to disk
# (or copy .env.example → .env; the pipeline auto-loads it)

npm run pipeline                 # rainfall (B01 default) — acquire → parse → reconcile → mint → demo
npm run pipeline:reservoir       # CWC reservoir storage (B02)
```

| Command | What it does |
|---|---|
| `npm run pipeline` / `npm run pipeline -- <dataset>` | Full Stage 0→3 + demonstration query for a dataset (default: rainfall) |
| `npm run pipeline:rainfall` · `npm run pipeline:reservoir` | The two datasets by name |
| `npm run query -- <dataset>` | Re-run the canonical-model demonstration on the latest Dataset Version (no network) |
| `npm run verify -- <dataset>` | Determinism self-test — Stages 1→3 twice; asserts an identical content-addressed id (INV-7) |
| `npm run verify:rainfall` | **Regression anchor:** asserts IMD still mints `v1-f64b25f21278` (B01 unchanged) |
| `npm run typecheck` | `tsc --noEmit` over the pipeline |

The API key is read from the environment **only**; it is redacted from every recorded URL and is
never written to any snapshot, manifest, or repo file (`technology.md` §13). Both datasets acquire
from data.gov.in with the same free key.

## What it produces (under `data/`, git-ignored — rebuildable / object-store data)

```
data/raw/<source-slug>/<hash>/            Stage 0  raw snapshot (byte-faithful NDJSON) + retrieval manifest
data/staging/<prefix>__<hash>.parquet     Stage 1  typed staging layer (VP1 passed)
data/datasets/<dataset>/v1-<hash>/        Stage 3  immutable Dataset Version:
    observation.parquet   provenance.parquet   [crosswalk.parquet — only if one applies]
    dim_indicator.parquet dim_variable.parquet dim_place.parquet
    data-dictionary.md    dataset-version-manifest.json
```

`crosswalk.parquet` is present for rainfall (the grid→district reallocation) and **absent** for
reservoirs (a measured point reading crosses no crosswalk — its absence is a finding, not an omission).

## Code map

```
pipeline/src/
  lib/                          SHARED PLATFORM (dataset-neutral)
    canon.ts      frozen studio canon only (versions, taxonomy, calendars, period types, invariants, paths)
    types.ts      canonical Observation / Provenance / Crosswalk shapes
    spec.ts       the DatasetSpec interface — the one abstraction B02 demanded
    hash.ts       deterministic content addressing (snapshot, Dataset Version, Observation id)
    duck.ts       thin typed DuckDB wrapper (typed Parquet write, BigInt/DATE normalization)
    datagovin.ts  shared data.gov.in datastore client (URL build, key redaction, retry, NA parse)
    env.ts        loads .env (the API key) before anything reads process.env
  stages/                       SHARED ENGINE (Stages 0→3, spec-driven)
    00-acquire.ts   fetch + byte-faithful snapshot + manifest (key redacted)
    01-parse.ts     parse → typed staging Parquet;  VP1 structural gate
    02-reconcile.ts emit + VP2 core + M7 (stated generally);  calls spec.derive
    03-mint.ts      content-addressed immutable Dataset Version;  VP3 two-clocks + round-trip
    demo-query.ts   per-dataset canonical-model demonstration
  datasets/                     DATASET-SPECIFIC (the plugins)
    index.ts        the dataset registry (resolve a spec by name)
    rainfall/spec.ts   IMD district rainfall (B01)
    reservoir/spec.ts  CWC reservoir storage (B02)
  run.ts            orchestrates Stage 0→3 + the query for a chosen dataset
  verify-determinism.ts   INV-7 self-test for a chosen dataset
```

## The one rule it obeys

**The build *is* the Methodology, executed** (`technology.md` T5). A data update (Phase 8) is a
*re-run* (`npm run pipeline …`), never a hand-edit; every output is immutable and content-addressed,
so change *mints* a new artifact and never mutates an old one (`data-model.md` M4).

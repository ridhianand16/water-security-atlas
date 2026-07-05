/**
 * duck.ts — a thin, typed wrapper over @duckdb/node-api (the studio's canonical
 * in-process build-time engine, technology.md §4). Keeps stage code readable and
 * gives precise control over Parquet column types (so the durable output is a
 * clean, portable schema — T2).
 */
import { DuckDBInstance } from '@duckdb/node-api';

/** SQL-literal encoders — precise type control for typed CREATE + INSERT. */
export const lit = {
  str(v: string | null): string {
    return v === null ? 'NULL' : `'${v.replace(/'/g, "''")}'`;
  },
  dbl(v: number | null): string {
    return v === null || Number.isNaN(v) ? 'NULL' : `${v}::DOUBLE`;
  },
  int(v: number | null): string {
    return v === null ? 'NULL' : `${Math.trunc(v)}`;
  },
  bool(v: boolean): string {
    return v ? 'TRUE' : 'FALSE';
  },
  date(v: string | null): string {
    return v === null ? 'NULL' : `DATE '${v}'`;
  },
  /** LIST<VARCHAR> literal, e.g. ['a','b']. */
  strList(v: string[]): string {
    return `[${v.map((s) => lit.str(s)).join(', ')}]`;
  },
};

export type ColumnDef = {
  name: string;
  type: string; // DuckDB type, e.g. 'VARCHAR', 'DOUBLE', 'DATE', 'VARCHAR[]', 'BOOLEAN'
  encode: (row: Record<string, unknown>) => string; // -> SQL literal
};

/** Normalize DuckDB values (BigInt, DATE/TIMESTAMP objects) into JSON-safe JS. */
function normalize(v: unknown): unknown {
  if (typeof v === 'bigint') {
    return v >= BigInt(Number.MIN_SAFE_INTEGER) && v <= BigInt(Number.MAX_SAFE_INTEGER)
      ? Number(v)
      : v.toString();
  }
  if (v && typeof v === 'object') {
    const cn = v.constructor?.name ?? '';
    const days = (v as { days?: unknown }).days;
    if (cn === 'DuckDBDateValue' && typeof days === 'number') {
      return new Date(days * 86400000).toISOString().slice(0, 10); // DATE → YYYY-MM-DD
    }
    if (cn.startsWith('DuckDB')) return String(v); // other DuckDB value objects → their string form
  }
  return v;
}

export class Duck {
  private constructor(
    private readonly inst: Awaited<ReturnType<typeof DuckDBInstance.create>>,
    private readonly con: Awaited<ReturnType<InstanceType<typeof DuckDBInstance>['connect']>>
  ) {}

  static async open(path = ':memory:'): Promise<Duck> {
    const inst = await DuckDBInstance.create(path);
    const con = await inst.connect();
    return new Duck(inst, con);
  }

  async run(sql: string): Promise<void> {
    await this.con.run(sql);
  }

  /** Run a query and return plain row objects (BigInt normalized). */
  async all(sql: string): Promise<Record<string, unknown>[]> {
    const reader = await this.con.runAndReadAll(sql);
    return reader.getRowObjects().map((row) => {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row)) out[k] = normalize(v);
      return out;
    });
  }

  async scalar<T = unknown>(sql: string): Promise<T> {
    const rows = await this.all(sql);
    const first = rows[0];
    if (!first) throw new Error(`scalar(): query returned no rows: ${sql}`);
    return Object.values(first)[0] as T;
  }

  /** Create a typed table and insert rows with exact column types. */
  async createTable(table: string, cols: ColumnDef[], rows: Record<string, unknown>[]): Promise<void> {
    const schema = cols.map((c) => `${c.name} ${c.type}`).join(', ');
    await this.run(`CREATE OR REPLACE TABLE ${table} (${schema})`);
    if (rows.length === 0) return;
    const colNames = cols.map((c) => c.name).join(', ');
    // Batch inserts to keep statements a sane size.
    const BATCH = 500;
    for (let i = 0; i < rows.length; i += BATCH) {
      const slice = rows.slice(i, i + BATCH);
      const values = slice
        .map((r) => `(${cols.map((c) => c.encode(r)).join(', ')})`)
        .join(',\n');
      await this.run(`INSERT INTO ${table} (${colNames}) VALUES\n${values}`);
    }
  }

  /** Write a table (or SELECT) to a Parquet file. */
  async copyToParquet(source: string, outPath: string): Promise<void> {
    const from = source.trim().toUpperCase().startsWith('SELECT') ? `(${source})` : source;
    await this.run(`COPY ${from} TO '${outPath}' (FORMAT parquet)`);
  }

  async close(): Promise<void> {
    // Neo API cleans up on GC; explicit disconnect is best-effort.
    try {
      (this.con as unknown as { disconnectSync?: () => void }).disconnectSync?.();
    } catch {
      /* no-op */
    }
  }
}

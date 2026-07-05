/**
 * datagovin.ts — the shared data.gov.in datastore client.
 *
 * Both declared sources of truth (IMD rainfall, CWC reservoirs) are acquired through the
 * SAME access route: the data.gov.in Open Government Data (GODL) datastore API (WSA-S-22).
 * B01 had this logic inline in the IMD acquire stage; B02 showed it is route-generic, so it
 * lives here and both datasets share it.
 *
 * Discipline held here for every dataset (technology.md §13):
 *   - the API key is read from env by the caller and passed in; it is NEVER written anywhere;
 *   - every recorded URL has the key redacted;
 *   - transient failures retry with backoff (the shared key is rate-limited).
 */
export const DATASTORE_BASE = 'https://api.data.gov.in/resource';
export const REDACTED_KEY = '***REDACTED***';

export type RawRecord = Record<string, unknown>;

/** Build a datastore URL for one resource + filters + page window. */
export function buildDatastoreUrl(
  resourceId: string,
  apiKey: string,
  filters: Record<string, string>,
  limit: number,
  offset: number
): string {
  const params = [
    `api-key=${encodeURIComponent(apiKey)}`,
    'format=json',
    `limit=${limit}`,
    `offset=${offset}`,
    ...Object.entries(filters).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`),
  ];
  return `${DATASTORE_BASE}/${resourceId}?${params.join('&')}`;
}

/** Redact the api-key from a URL so it can be safely recorded in a manifest. */
export function redact(url: string): string {
  return url.replace(/api-key=[^&]+/i, `api-key=${REDACTED_KEY}`);
}

export type Page = { total: number; count: number; records: RawRecord[] };

/** Fetch one datastore page with retry + backoff. Throws (redacted) after 3 attempts. */
export async function fetchPage(url: string): Promise<Page> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as {
        status?: string;
        total?: number;
        count?: number;
        records?: RawRecord[];
      };
      if (body.status !== 'ok') throw new Error(`API status=${body.status}`);
      return {
        total: Number(body.total ?? 0),
        count: Number(body.count ?? 0),
        records: body.records ?? [],
      };
    } catch (err) {
      if (attempt === 3) throw new Error(`acquire: ${redact(url)} failed after 3 attempts: ${String(err)}`);
      await new Promise((r) => setTimeout(r, 400 * attempt)); // brief backoff (shared key is rate-limited)
    }
  }
  throw new Error('unreachable');
}

/** A shared numeric parser: "" / "NA" → null (a GAP, not a zero — N4). Used by parsers. */
export function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (s === '' || s.toUpperCase() === 'NA') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

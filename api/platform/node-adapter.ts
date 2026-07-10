/**
 * platform/node-adapter.ts — the Node-specific glue (build / local-run edge, never the request path itself).
 *
 * Three generic pieces:
 *   - `FilesystemStorageAdapter` — the `StorageAdapter` over a local directory. This is the swappable seam
 *     the Product Director named: an `R2StorageAdapter` (S3-compatible) drops in later with NO change to the
 *     runtime (technology.md §9). Artifacts are read from storage on demand — the runtime holds no data copy.
 *   - `loadApi(manifestPath, storageRoot)` — read a compiled route manifest and wire it to a storage adapter.
 *   - `serve(handler, port)` — bridge `node:http` ⇄ the Web-`Fetch` handler so the SAME handler that runs on
 *     a Cloudflare Worker runs locally. On the edge this file is dropped; the Worker invokes the handler directly.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { LoadedApi, RouteDef, RouteManifest, StorageAdapter } from './types.ts';

/** Read-only artifacts from a local directory. Keys are paths relative to `root`. */
export class FilesystemStorageAdapter implements StorageAdapter {
  constructor(private readonly root: string) {}
  read(key: string): Promise<string> {
    const full = resolve(this.root, key);
    if (!full.startsWith(resolve(this.root))) return Promise.reject(new Error(`Refused key escaping storage root: '${key}'`));
    return new Promise((res, rej) => readFile(full, 'utf8', (err, data) => (err ? rej(err) : res(data))));
  }
}

/** Load a route manifest and bind it to a storage adapter (filesystem by default). */
export function loadApi(manifestPath: string, storageRoot: string, adapter?: StorageAdapter): LoadedApi {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as RouteManifest;
  const routes = new Map<string, RouteDef>(manifest.routes.map((r) => [r.path, r]));
  return { manifest, adapter: adapter ?? new FilesystemStorageAdapter(storageRoot), routes };
}

/** Start a local HTTP server delegating to the Web-Fetch handler. Returns a stop() function. */
export function serve(handler: (req: Request) => Promise<Response>, port: number): { stop: () => Promise<void> } {
  const server = createServer((nodeReq, nodeRes) => void bridge(handler, nodeReq, nodeRes));
  server.listen(port);
  return { stop: () => new Promise<void>((res, rej) => server.close((err) => (err ? rej(err) : res()))) };
}

async function bridge(handler: (req: Request) => Promise<Response>, nodeReq: IncomingMessage, nodeRes: ServerResponse): Promise<void> {
  try {
    const host = nodeReq.headers.host ?? 'localhost';
    const req = new Request(`http://${host}${nodeReq.url ?? '/'}`, { method: nodeReq.method ?? 'GET', headers: toHeaders(nodeReq.headers) });
    const res = await handler(req);
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => (headers[k] = v));
    nodeRes.writeHead(res.status, headers);
    const text = await res.text();
    nodeRes.end(text.length ? text : undefined);
  } catch (err) {
    nodeRes.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    nodeRes.end(JSON.stringify({ error: { status: 500, code: 'internal', message: err instanceof Error ? err.message : String(err) } }));
  }
}

function toHeaders(nodeHeaders: IncomingMessage['headers']): Headers {
  const h = new Headers();
  for (const [k, v] of Object.entries(nodeHeaders)) {
    if (v == null) continue;
    h.set(k, Array.isArray(v) ? v.join(', ') : v);
  }
  return h;
}

/** Convenience for the local runner: the newest compiled manifest under `data/api/`. */
export function latestManifestPath(dataRoot: string): string {
  const apiRoot = join(dataRoot, 'api');
  let dirs: string[];
  try {
    dirs = readdirSync(apiRoot).filter((d) => d.startsWith('v'));
  } catch {
    throw new Error(`No compiled API manifest under ${apiRoot}. Run \`npm run api:build\` first.`);
  }
  if (dirs.length === 0) throw new Error(`No compiled API manifest under ${apiRoot}. Run \`npm run api:build\` first.`);
  const newest = dirs.map((d) => ({ d, t: statSync(join(apiRoot, d)).mtimeMs })).sort((a, b) => b.t - a.t)[0]!.d;
  return join(apiRoot, newest, 'route-manifest.json');
}

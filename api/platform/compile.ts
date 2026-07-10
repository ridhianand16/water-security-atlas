/**
 * platform/compile.ts — the generic API COMPILER (build-time). Observatory-agnostic.
 *
 * It does NOT produce any copy of the observatory's data. Its whole output is API-specific METADATA:
 *   - a route manifest (route → existing artifact + optional subtree pointer + cache policy + ETag), and
 *   - whatever small index artifacts the observatory supplied (discovery / search / reference registries).
 *
 * To make responses cacheable and reproducible, it precomputes each route's ETag — the content identity of
 * exactly what that route returns — by reading the EXISTING Publication Artifact (or the supplied index
 * body) and hashing it with vintage clocks excluded (M5). So re-compiling from the same immutable Dataset
 * Versions yields byte-identical ETags and the same `manifest_id` (INV-7 / T5). It performs no analytical
 * work: it reads, selects a declared subtree, and hashes.
 */
import { etagOf, sha256Text, stableContentString } from './content-address.ts';
import { resolvePointer } from './json-pointer.ts';
import type { ApiMeta, RouteDef, RouteManifest, StorageAdapter } from './types.ts';

export const MANIFEST_SCHEMA = 'pdl-api-routes/v1';

/** A route as the observatory declares it — everything but the ETag, which the compiler computes. */
export type RouteDraft = Omit<RouteDef, 'etag'>;

/** A small API-specific artifact the observatory generates (discovery/search/reference index). Not data. */
export type GeneratedArtifact = { file: string; body: unknown };

export type CompileInput = {
  routes: RouteDraft[];
  generated: GeneratedArtifact[];
  meta: ApiMeta;
  compilerVersion: string;
  /** Read an EXISTING publication artifact by storage key (used to compute ETags for artifact routes). */
  readArtifact: StorageAdapter['read'];
};

export type CompileOutput = {
  manifest: RouteManifest;
  /** Files to persist under the storage root (route manifest + the generated index artifacts). */
  files: { relPath: string; text: string }[];
};

export async function compileManifest(input: CompileInput): Promise<CompileOutput> {
  const { meta, compilerVersion, readArtifact } = input;
  assertUniquePaths(input.routes);

  // Generated index bodies, by their (manifest-relative) file name; serialized once, hashed for ETags.
  const generatedText = new Map<string, string>();
  const generatedEtag = new Map<string, string>();
  for (const g of input.generated) {
    generatedText.set(g.file, JSON.stringify(g.body, null, 2) + '\n');
    generatedEtag.set(g.file, etagOf(g.body));
  }

  // Compute each route's ETag from the exact content it returns.
  const withEtags: { draft: RouteDraft; etag?: string }[] = [];
  for (const draft of [...input.routes].sort((a, b) => a.path.localeCompare(b.path))) {
    let etag: string | undefined;
    if (draft.strategy === 'artifact' || draft.strategy === 'artifact-view') {
      if (!draft.storage_key) throw new Error(`COMPILE FAILED: route '${draft.path}' (${draft.strategy}) has no storage_key.`);
      const parsed = JSON.parse(await readArtifact(draft.storage_key));
      const returned = draft.strategy === 'artifact-view' ? resolvePointer(parsed, draft.pointer ?? '') : parsed;
      etag = etagOf(returned);
    } else if (draft.strategy === 'index' || draft.strategy === 'search') {
      const key = draft.storage_key;
      if (!key || !generatedEtag.has(key)) throw new Error(`COMPILE FAILED: route '${draft.path}' references unknown generated artifact '${key}'.`);
      etag = generatedEtag.get(key);
    } // health: no etag (dynamic)
    withEtags.push({ draft, etag });
  }

  // Content identity of the manifest: a pure function of WHAT each route returns (path + strategy + pointer
  // + content ETag) and the meta — NOT of physical storage keys or vintage clocks. Same Dataset Versions →
  // same snapshot set → same ETags → same fingerprint (reproducibility, INV-7).
  const identity = withEtags.map(({ draft, etag }) => ({ path: draft.path, strategy: draft.strategy, pointer: draft.pointer ?? '', etag: etag ?? null }));
  const content_fingerprint = sha256Text(stableContentString({ routes: identity, meta }));
  const manifest_id = `${meta.api_version}-${content_fingerprint.slice(0, 12)}`;

  // Now that the id is known, place the generated artifacts under this manifest's directory and finalize routes.
  const bundleDir = `api/${manifest_id}`;
  const files: CompileOutput['files'] = [];
  const keyForGenerated = new Map<string, string>(); // file → final storage key
  for (const [file, text] of generatedText) {
    const key = `${bundleDir}/${file}`;
    keyForGenerated.set(file, key);
    files.push({ relPath: key, text });
  }

  const routes: RouteDef[] = withEtags.map(({ draft, etag }) => {
    const storage_key =
      draft.strategy === 'index' || draft.strategy === 'search' ? keyForGenerated.get(draft.storage_key!) : draft.storage_key;
    return { ...draft, storage_key, etag };
  });

  const manifest: RouteManifest = {
    manifest_schema: MANIFEST_SCHEMA,
    manifest_id,
    compiler_version: compilerVersion,
    content_fingerprint,
    compiled_at: new Date().toISOString(), // vintage — excluded from content_fingerprint (M5)
    meta,
    routes,
  };
  files.unshift({ relPath: `${bundleDir}/route-manifest.json`, text: JSON.stringify(manifest, null, 2) + '\n' });

  return { manifest, files };
}

/** The deterministic content fingerprint alone (for the determinism gate — compile twice, compare). */
export async function fingerprintOnly(input: Omit<CompileInput, 'compilerVersion'>): Promise<string> {
  const generatedEtag = new Map<string, string>();
  for (const g of input.generated) generatedEtag.set(g.file, etagOf(g.body));
  const identity: unknown[] = [];
  for (const draft of [...input.routes].sort((a, b) => a.path.localeCompare(b.path))) {
    let etag: string | null = null;
    if (draft.strategy === 'artifact' || draft.strategy === 'artifact-view') {
      const parsed = JSON.parse(await input.readArtifact(draft.storage_key!));
      etag = etagOf(draft.strategy === 'artifact-view' ? resolvePointer(parsed, draft.pointer ?? '') : parsed);
    } else if (draft.strategy === 'index' || draft.strategy === 'search') {
      etag = generatedEtag.get(draft.storage_key!) ?? null;
    }
    identity.push({ path: draft.path, strategy: draft.strategy, pointer: draft.pointer ?? '', etag });
  }
  return sha256Text(stableContentString({ routes: identity, meta: input.meta }));
}

function assertUniquePaths(routes: RouteDraft[]): void {
  const seen = new Set<string>();
  for (const r of routes) {
    if (seen.has(r.path)) throw new Error(`COMPILE FAILED: duplicate route path '${r.path}'.`);
    seen.add(r.path);
  }
}

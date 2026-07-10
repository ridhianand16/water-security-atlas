/**
 * observatory/indexes.ts — the ONLY new artifacts the API build emits, and the build-time faithfulness gates.
 *
 * Each generated artifact answers a question NO existing Publication Artifact answers, so none duplicates
 * data (the Director's test):
 *   - endpoint-index — discovery: the list of endpoints, the pinned Dataset Versions, documentation links.
 *   - search-index   — a prebuilt substring index (technology.md §6). An index is metadata about the data.
 *   - sources-index  — the observatory-wide, DEDUPLICATED Source Register references (a registry, not figures).
 *   - methodology-index — the deduplicated methodologies + the documents that define them (a registry).
 *
 * They carry ids, names, and short searchable text — never an Observation value. `assertFaithful` proves,
 * at build, that the route map is honest: pointers resolve, reservoirs stay regional (INV-6), publication is
 * blocked (INV-8), and the registries contain only registry fields (no figures).
 */
import type { GeneratedArtifact } from '../platform/compile.ts';
import type { RouteDraft } from '../platform/compile.ts';
import type { ApiMeta } from '../platform/types.ts';
import { GENERATED } from './routes.ts';
import type { SnapshotSet } from './snapshots.ts';

const SOURCE_KEYS = new Set(['register_id', 'role', 'scope', 'origin', 'access_route_register_id']);
const SEARCH_DOC_KEYS = new Set(['id', 'type', 'title', 'text', 'link']);

function compactMeta(meta: ApiMeta) {
  const { headers: _h, ...rest } = meta;
  return rest;
}

/** Build the four generated index bodies from the loaded snapshot set + the route map + the API meta. */
export function buildIndexes(set: SnapshotSet, routes: RouteDraft[], meta: ApiMeta): GeneratedArtifact[] {
  const meta0 = compactMeta(meta);
  const provenanceNote = set.districts[0]?.provenance_note ?? '';

  // ── endpoint-index (discovery) ─────────────────────────────────────────────────────────
  const endpoints = routes.map((r) => ({
    method: 'GET',
    path: r.path,
    title: r.title,
    description: r.description,
    strategy: r.strategy,
    ...(r.strategy === 'artifact' || r.strategy === 'artifact-view'
      ? { serves: { artifact: r.storage_key, ...(r.pointer ? { pointer: r.pointer } : {}) } }
      : {}),
  }));
  const districts = set.districts.map((d) => ({
    place_id: d.district.place_id,
    name: d.district.name,
    state: d.district.state,
    links: {
      self: `/v1/districts/${d.district.place_id}`,
      availability: `/v1/districts/${d.district.place_id}/availability`,
      rainfall: `/v1/districts/${d.district.place_id}/rainfall`,
      reservoirs: `/v1/districts/${d.district.place_id}/reservoirs`,
    },
  }));
  const endpointIndex: GeneratedArtifact = {
    file: GENERATED.endpointIndex,
    body: {
      meta: meta0,
      title: meta.title,
      description:
        'Read-only publication API for the Water Security Atlas. Every response is an existing immutable Publication Artifact (a B04 District Snapshot or the set manifest) or a declared subtree of one; the API computes nothing at runtime.',
      contract: {
        api_version: meta.api_version,
        versioning: 'The contract (response grammar) version is the /v1 path prefix. The DATA version is the snapshot-set id, carried on X-WSA-Snapshot-Set and in meta.source_artifact_id.',
        publication: meta.publication,
      },
      endpoints,
      districts,
      datasets: meta.dataset_versions,
      documentation: [
        { title: 'API architecture & report', path: 'docs/api-architecture.md' },
        { title: 'Snapshot strategy (the artifacts served)', path: 'docs/snapshot-strategy.md' },
        { title: 'Source Register (canonical)', path: 'docs/source-register.md' },
        { title: 'Methodology', path: 'docs/methodology.md' },
        { title: 'Decision record — Observatory API', path: 'decisions/0005-observatory-api.md' },
      ],
      provenance_note: provenanceNote,
    },
  };

  // ── search-index (prebuilt) ──────────────────────────────────────────────────────────
  const docs: { id: string; type: string; title: string; text: string; link: string }[] = [];
  for (const d of set.districts)
    docs.push({
      id: d.district.place_id,
      type: 'district',
      title: d.district.name,
      text: `${d.district.name} ${d.district.state} district water availability rainfall ${d.question}`.toLowerCase(),
      link: `/v1/districts/${d.district.place_id}`,
    });
  const seenIndicator = new Set<string>();
  for (const d of set.districts)
    for (const ind of d.indicators)
      if (!seenIndicator.has(ind.indicator_id)) {
        seenIndicator.add(ind.indicator_id);
        docs.push({
          id: ind.indicator_id,
          type: 'indicator',
          title: ind.name,
          text: `${ind.name} ${ind.definition} ${ind.canonical_unit} ${ind.uncertainty_semantics}`.toLowerCase(),
          link: `/v1/districts/${d.district.place_id}/rainfall`,
        });
      }
  for (const dv of meta.dataset_versions)
    docs.push({ id: dv.version_id, type: 'dataset', title: dv.name, text: `${dv.name} ${dv.version_id} ${dv.role} dataset version`.toLowerCase(), link: '/v1/datasets' });
  for (const s of dedupeSources(set))
    docs.push({ id: s.register_id, type: 'source', title: s.origin, text: `${s.register_id} ${s.origin} ${s.role}`.toLowerCase(), link: '/v1/sources' });
  const searchIndex: GeneratedArtifact = { file: GENERATED.searchIndex, body: { meta: meta0, generated: 'prebuilt static index (technology.md §6)', doc_count: docs.length, docs } };

  // ── sources-index (registry) ─────────────────────────────────────────────────────────
  const sources = dedupeSources(set);
  const sourcesIndex: GeneratedArtifact = {
    file: GENERATED.sourcesIndex,
    body: {
      meta: meta0,
      note: 'The Source Register references cited by the current publication artifacts, deduplicated. Provenance terminates at the primary agency (IMD / CWC), never at the data.gov.in access route.',
      canonical_home: 'docs/source-register.md',
      count: sources.length,
      sources,
    },
  };

  // ── methodology-index (registry) ─────────────────────────────────────────────────────
  const methodologies = dedupeMethodologies(set);
  const methodologyIndex: GeneratedArtifact = {
    file: GENERATED.methodologyIndex,
    body: {
      meta: meta0,
      note: 'The methodologies the served figures were derived under. Each Observation also carries its own methodology_version in its provenance.',
      builder_methodology_version: meta.version_stamps.builder_methodology_version,
      documents: [
        { title: 'Methodology', path: 'docs/methodology.md' },
        { title: 'Build pipeline', path: 'docs/build-pipeline.md' },
        { title: 'Integration strategy', path: 'docs/integration-strategy.md' },
        { title: 'Snapshot strategy', path: 'docs/snapshot-strategy.md' },
      ],
      count: methodologies.length,
      methodologies,
    },
  };

  return [endpointIndex, searchIndex, sourcesIndex, methodologyIndex];
}

function dedupeSources(set: SnapshotSet): { register_id: string; role: string; scope: string; origin: string; access_route_register_id?: string }[] {
  const byId = new Map<string, { register_id: string; role: string; scope: string; origin: string; access_route_register_id?: string }>();
  for (const d of set.districts)
    for (const s of d.sources) if (!byId.has(s.register_id)) byId.set(s.register_id, { register_id: s.register_id, role: s.role, scope: s.scope, origin: s.origin, ...(s.access_route_register_id ? { access_route_register_id: s.access_route_register_id } : {}) });
  return [...byId.values()].sort((a, b) => a.register_id.localeCompare(b.register_id));
}

function dedupeMethodologies(set: SnapshotSet): { version: string; document: string; applies_to: string }[] {
  const byVer = new Map<string, { version: string; document: string; applies_to: string }>();
  for (const d of set.districts) for (const m of d.methodology_references) if (!byVer.has(m.version)) byVer.set(m.version, { version: m.version, document: m.document, applies_to: m.applies_to });
  return [...byVer.values()].sort((a, b) => a.version.localeCompare(b.version));
}

/**
 * Build-time faithfulness gates — proof, before anything is served, that the route map is HONEST and the
 * generated registries carry no figures. A failure halts the build (mirrors the pipeline's VP gates).
 */
export function assertFaithful(set: SnapshotSet, indexes: GeneratedArtifact[]): void {
  // G-PUB: publication blocked, and it is surfaced (INV-8).
  if (set.manifest.is_publishable !== false) throw new Error('API GATE G-PUB FAILED: snapshot-set manifest claims publishable (INV-8).');
  for (const d of set.districts) {
    if (d.publication?.is_publishable !== false) throw new Error(`API GATE G-PUB FAILED: ${d.district.place_id} claims publishable (INV-8).`);
    // G-PTR: the pointers the route map uses must resolve to the expected shapes (stability of the mapping).
    if (!Array.isArray(d.indicators)) throw new Error(`API GATE G-PTR FAILED: ${d.district.place_id} #/indicators is not an array.`);
    if (!d.regional_context || typeof d.regional_context !== 'object') throw new Error(`API GATE G-PTR FAILED: ${d.district.place_id} #/regional_context missing.`);
    if (d.dimension_coverage?.[0]?.dimension !== 'availability') throw new Error(`API GATE G-PTR FAILED: ${d.district.place_id} #/dimension_coverage/0 is not 'availability'.`);
    // G-HONEST: reservoirs are NEVER a district fact (INV-6). The /reservoirs view must stay regional.
    if (d.regional_context.attributed_to_district !== false) throw new Error(`API GATE G-HONEST FAILED: ${d.district.place_id} regional_context attributed to district (INV-6).`);
  }
  // G-REGISTRY: the generated registries carry only registry fields — no Observation values leaked into indexes.
  const sources = indexes.find((i) => i.file === GENERATED.sourcesIndex)!.body as { sources: Record<string, unknown>[] };
  for (const s of sources.sources) for (const k of Object.keys(s)) if (!SOURCE_KEYS.has(k)) throw new Error(`API GATE G-REGISTRY FAILED: sources-index carries a non-registry field '${k}'.`);
  const search = indexes.find((i) => i.file === GENERATED.searchIndex)!.body as { docs: Record<string, unknown>[] };
  for (const doc of search.docs) for (const k of Object.keys(doc)) if (!SEARCH_DOC_KEYS.has(k)) throw new Error(`API GATE G-REGISTRY FAILED: search-index doc carries a non-index field '${k}'.`);
}

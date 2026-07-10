/**
 * platform/json-pointer.ts — RFC-6901 JSON Pointer resolution. Generic, pure, no domain knowledge.
 *
 * This is the ONLY "shaping" the runtime does, and it is deliberately the weakest possible one: given a
 * pointer STRING that the observatory declared at build time (its resource mapping) and an artifact the
 * runtime just read, return the referenced subtree. It selects; it never computes, aggregates, or alters a
 * value. `/districts/{id}/rainfall` resolving to `<snapshot>#/indicators` is a static pointer applied by
 * this function — the domain decision ("rainfall lives at /indicators") is data in the route manifest, not
 * logic in the engine. Every value returned is byte-identical to the value in the artifact.
 */

/** Resolve an RFC-6901 pointer against a value. '' returns the whole value. Throws if the path is absent. */
export function resolvePointer(doc: unknown, pointer: string): unknown {
  if (pointer === '') return doc;
  if (!pointer.startsWith('/')) throw new Error(`Invalid JSON Pointer (must start with '/'): '${pointer}'`);
  let cur: unknown = doc;
  for (const rawToken of pointer.split('/').slice(1)) {
    const token = rawToken.replace(/~1/g, '/').replace(/~0/g, '~'); // RFC-6901 unescaping
    if (Array.isArray(cur)) {
      const idx = Number(token);
      if (!Number.isInteger(idx) || idx < 0 || idx >= cur.length) throw new Error(`JSON Pointer '${pointer}': index '${token}' out of range`);
      cur = cur[idx];
    } else if (cur && typeof cur === 'object') {
      if (!(token in (cur as Record<string, unknown>))) throw new Error(`JSON Pointer '${pointer}': key '${token}' not found`);
      cur = (cur as Record<string, unknown>)[token];
    } else {
      throw new Error(`JSON Pointer '${pointer}': cannot descend into a scalar at '${token}'`);
    }
  }
  return cur;
}

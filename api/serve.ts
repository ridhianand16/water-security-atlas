/**
 * api/serve.ts — run the local Water Security Atlas API server. `npm run api:serve` (or `npm run api`).
 *
 * Loads the latest compiled route manifest, wires it to the filesystem storage adapter, and serves the pure
 * Web-`Fetch` handler over `node:http`. The SAME handler deploys to a Cloudflare Worker unchanged; only this
 * thin `node:http` bridge is local. If nothing is compiled yet, it builds first.
 */
import { buildApi, DATA_ROOT } from './build.ts';
import { createHandler } from './platform/server.ts';
import { latestManifestPath, loadApi, serve } from './platform/node-adapter.ts';

async function main(): Promise<void> {
  let manifestPath: string;
  try {
    manifestPath = latestManifestPath(DATA_ROOT);
  } catch {
    console.log('No compiled manifest found — building first…\n');
    manifestPath = (await buildApi({ quiet: true })).dir + '/route-manifest.json';
  }

  const api = loadApi(manifestPath, DATA_ROOT);
  const handler = createHandler(api);
  const port = Number(process.env.PORT ?? 8787);
  const { stop } = serve(handler, port);

  console.log(`═══ Water Security Atlas — Observatory API (v1) ═══`);
  console.log(`  manifest   ${api.manifest.manifest_id}  ·  source ${api.manifest.meta.source_artifact_id}`);
  console.log(`  publication ${api.manifest.meta.publication.is_publishable ? 'publishable' : 'BLOCKED (INV-8)'}`);
  console.log(`  listening  http://localhost:${port}\n`);
  console.log('  Try:');
  for (const r of api.manifest.routes.filter((x) => !x.path.includes('{')).slice(0, 40)) console.log(`    curl -s http://localhost:${port}${r.path}`);
  console.log('\n  Ctrl-C to stop.');

  const shutdown = () => void stop().then(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('✗ API SERVER HALTED:', err instanceof Error ? err.message : err);
  process.exit(1);
});

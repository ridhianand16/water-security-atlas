/**
 * integration/run.ts — resolve an integration spec, then run the engine: build → (determinism gate)
 * → mint → demonstrate.
 *
 * run.ts is thin on purpose: it picks the observatory's integration spec and drives the domain-agnostic
 * engine (`build.ts`). Adding a second integration is: write its `IntegrationSpec` in an observatory
 * module, resolve it here — nothing in the engine changes.
 *
 *   npm run integrate    # build the integration from the pinned Dataset Versions, mint, demonstrate
 *
 * Prerequisite: both source pipelines have been run at least once
 *   (npm run pipeline:rainfall && npm run pipeline:reservoir).
 */
import { availabilityView } from '../observatory/availability-view.ts';
import { buildIntegration, fingerprintOf, mintIntegration } from './build.ts';
import { runIntegrationDemo } from './demo.ts';

async function main(): Promise<void> {
  const spec = availabilityView;
  console.log(`═══ Water Security Atlas — cross-dataset integration · ${spec.integrationName} ═══\n`);

  console.log('▶ Build — compose the pinned immutable Dataset Versions (the smallest honest join)');
  const a = await buildIntegration(spec);

  // Determinism gate (INV-7): a second independent build must fingerprint identically. The id carries
  // no wall-clock, so same inputs → same integration version id.
  console.log('▶ Determinism gate — rebuild independently and compare fingerprints');
  const b = await buildIntegration(spec);
  if (fingerprintOf(spec, a) !== fingerprintOf(spec, b))
    throw new Error('NON-DETERMINISTIC integration build — same inputs produced different fingerprints (INV-7).');
  console.log(`  ✓ identical fingerprint across two builds (${fingerprintOf(spec, a).slice(0, 16)})`);

  console.log('\n▶ Mint — freeze the immutable, content-addressed integrated view');
  const { integrationId } = await mintIntegration(spec, a);

  console.log('\n▶ Demonstration query — the question neither dataset answers alone\n');
  await runIntegrationDemo();

  console.log(`\n✔ Integration complete (${integrationId}). Nothing published (both inputs are INV-8 blocked).`);
}

main().catch((err) => {
  console.error('\n✗ INTEGRATION HALTED:', err instanceof Error ? err.message : err);
  process.exit(1);
});

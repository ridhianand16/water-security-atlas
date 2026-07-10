/**
 * snapshot/run.ts — build → (determinism gate) → mint → demonstrate the District Snapshots.
 *
 * The snapshot layer sits ON TOP of the ingestion + integration layers: it consumes their immutable
 * versions and mints immutable, content-addressed reader artifacts. It reuses the engine primitives
 * (Duck, hash, canon) and touches neither dataset spec, Stages 0–3, nor the integration build.
 *
 *   npm run snapshot        # build all district snapshots, prove determinism, mint, demonstrate
 *
 * Prerequisites: the two source pipelines and the integration have each been run at least once
 *   (npm run pipeline:rainfall && npm run pipeline:reservoir && npm run integrate).
 */
import { buildSnapshots } from './build.ts';
import { runSnapshotDemo } from './demo.ts';
import { fingerprintSet, mintSnapshots } from './mint.ts';

async function main(): Promise<void> {
  console.log('═══ Water Security Atlas — District Snapshot Builder · availability (WY2010) ═══\n');

  console.log('▶ Build — project the pinned immutable Dataset/integration versions into per-district snapshots');
  const a = await buildSnapshots();
  console.log(`  built ${a.drafts.length} district snapshots: ${a.drafts.map((d) => d.district.name).join(', ')}`);

  // Determinism gate (INV-7): a second independent build must fingerprint identically. The id carries
  // no wall-clock, so same inputs → same snapshot-set id.
  console.log('▶ Determinism gate — rebuild independently and compare fingerprints');
  const b = await buildSnapshots();
  if (fingerprintSet(a) !== fingerprintSet(b))
    throw new Error('NON-DETERMINISTIC snapshot build — same inputs produced different fingerprints (INV-7).');
  console.log(`  ✓ identical fingerprint across two builds (${fingerprintSet(a).slice(0, 16)})`);

  console.log('\n▶ Mint — freeze the immutable, content-addressed District Snapshot set');
  const { setId } = await mintSnapshots(a);

  console.log('\n▶ Demonstration — read a snapshot as a consumer, then trace one figure home\n');
  await runSnapshotDemo();

  console.log(`\n✔ Snapshots complete (${setId}). Nothing published (inputs are INV-8 blocked; schema pre-Design-Brief).`);
}

main().catch((err) => {
  console.error('\n✗ SNAPSHOT BUILD HALTED:', err instanceof Error ? err.message : err);
  process.exit(1);
});

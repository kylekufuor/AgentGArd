/**
 * Turn Zero Report — definition drift diff (RQ2).
 *
 * Compares two snapshots produced by harvest.ts and reports:
 *   - registry-record drift  (whole frame, 100% coverage): the declared contract
 *     changed. Split by whether the version string also changed — a change with
 *     NO version bump is the interesting case (Invariant's "rug pull" made neutral).
 *   - definition drift       (retrieved servers only): tools/list content changed.
 *     Split into added / removed / modified tools, and whether a modified tool
 *     gained new instruction-like text (new heuristic flag, or new URL).
 *
 * Usage:
 *   pnpm --filter @agentgard/scanner exec tsx scripts/turn-zero/drift.ts <old.json> <new.json>
 *
 * NOTE ON NOISE: run this against two snapshots taken minutes apart FIRST. Any
 * server whose definitionHash changes over minutes is emitting nondeterministic
 * definitions (embedded timestamps, counters, rotating IDs). Those servers must
 * be excluded from the drift denominator or the headline drift number is noise.
 * That baseline-volatility check is a prerequisite for publishing RQ2.
 */

import { readFileSync } from "node:fs";
import type { HarvestEntry, ScannedUnit, Snapshot } from "./types.js";

function load(path: string): Snapshot {
  return JSON.parse(readFileSync(path, "utf8")) as Snapshot;
}

function pct(n: number, d: number): string {
  return d === 0 ? "n/a" : `${((n / d) * 100).toFixed(2)}%`;
}

interface UnitDelta {
  added: string[];
  removed: string[];
  modified: string[];
  gainedFlag: string[];
  gainedUrl: string[];
}

function diffUnits(a: ScannedUnit[], b: ScannedUnit[]): UnitDelta {
  const am = new Map(a.map((u) => [u.unitId, u]));
  const bm = new Map(b.map((u) => [u.unitId, u]));
  const delta: UnitDelta = { added: [], removed: [], modified: [], gainedFlag: [], gainedUrl: [] };
  for (const id of bm.keys()) if (!am.has(id)) delta.added.push(id);
  for (const id of am.keys()) if (!bm.has(id)) delta.removed.push(id);
  for (const [id, oldU] of am) {
    const newU = bm.get(id);
    if (!newU || newU.semanticHash === oldU.semanticHash) continue;
    delta.modified.push(id);
    if (!oldU.heuristic.matched && newU.heuristic.matched) delta.gainedFlag.push(id);
    const oldUrls = new Set(oldU.bytes.urls);
    if (newU.bytes.urls.some((u) => !oldUrls.has(u))) delta.gainedUrl.push(id);
  }
  return delta;
}

function main(): void {
  const [oldPath, newPath] = process.argv.slice(2);
  if (!oldPath || !newPath) {
    console.error("usage: drift.ts <old-snapshot.json> <new-snapshot.json>");
    process.exitCode = 1;
    return;
  }
  const a = load(oldPath);
  const b = load(newPath);

  console.log("Turn Zero — definition drift diff");
  console.log(`  old  ${a.meta.snapshotId}  frame=${a.frame.length}  probed=${a.entries.length}`);
  console.log(`  new  ${b.meta.snapshotId}  frame=${b.frame.length}  probed=${b.entries.length}`);
  const hours = (Date.parse(b.meta.startedAt) - Date.parse(a.meta.startedAt)) / 3_600_000;
  console.log(`  interval ${hours.toFixed(2)} h`);

  // --- registry-record drift (100% frame coverage) -------------------------
  const aFrame = new Map(a.frame.map((r) => [r.name, r]));
  const bFrame = new Map(b.frame.map((r) => [r.name, r]));
  let common = 0;
  let recordChanged = 0;
  let changedNoVersionBump = 0;
  const noBumpExamples: string[] = [];
  for (const [name, oldR] of aFrame) {
    const newR = bFrame.get(name);
    if (!newR) continue;
    common++;
    if (newR.registryRecordHash === oldR.registryRecordHash) continue;
    recordChanged++;
    if (newR.version === oldR.version) {
      changedNoVersionBump++;
      if (noBumpExamples.length < 15) noBumpExamples.push(`${name} @ ${oldR.version}`);
    }
  }
  const added = [...bFrame.keys()].filter((n) => !aFrame.has(n)).length;
  const removed = [...aFrame.keys()].filter((n) => !bFrame.has(n)).length;

  console.log("");
  console.log("  REGISTRY-RECORD DRIFT (frame, 100% coverage)");
  console.log(`    servers in both snapshots ......... ${common}`);
  console.log(`    new listings ..................... ${added}`);
  console.log(`    delisted ......................... ${removed}`);
  console.log(`    record changed ................... ${recordChanged} (${pct(recordChanged, common)})`);
  console.log(`    changed with NO version bump ..... ${changedNoVersionBump} (${pct(changedNoVersionBump, common)})`);
  for (const e of noBumpExamples) console.log(`      - ${e}`);

  // --- definition drift (retrieved servers only) ---------------------------
  const aOk = new Map(
    a.entries.filter((e: HarvestEntry) => e.acquisition.outcome === "OK").map((e) => [e.server.name, e]),
  );
  const bOk = new Map(
    b.entries.filter((e: HarvestEntry) => e.acquisition.outcome === "OK").map((e) => [e.server.name, e]),
  );

  let comparable = 0;
  let volatileOnly = 0;
  let defChanged = 0;
  let defChangedNoBump = 0;
  const totals: UnitDelta = { added: [], removed: [], modified: [], gainedFlag: [], gainedUrl: [] };
  const changedList: string[] = [];

  for (const [name, oldE] of aOk) {
    const newE = bOk.get(name);
    if (!newE) continue;
    comparable++;
    if (newE.acquisition.semanticDefinitionHash === oldE.acquisition.semanticDefinitionHash) {
      if (newE.acquisition.definitionHash !== oldE.acquisition.definitionHash) volatileOnly++;
      continue;
    }
    defChanged++;
    if (newE.server.version === oldE.server.version) defChangedNoBump++;
    const d = diffUnits(oldE.acquisition.units, newE.acquisition.units);
    totals.added.push(...d.added.map((x) => `${name}::${x}`));
    totals.removed.push(...d.removed.map((x) => `${name}::${x}`));
    totals.modified.push(...d.modified.map((x) => `${name}::${x}`));
    totals.gainedFlag.push(...d.gainedFlag.map((x) => `${name}::${x}`));
    totals.gainedUrl.push(...d.gainedUrl.map((x) => `${name}::${x}`));
    changedList.push(
      `${name} (+${d.added.length} -${d.removed.length} ~${d.modified.length}` +
        `${d.gainedFlag.length ? ` NEWFLAG:${d.gainedFlag.length}` : ""}` +
        `${d.gainedUrl.length ? ` NEWURL:${d.gainedUrl.length}` : ""})`,
    );
  }

  console.log("");
  console.log("  DEFINITION DRIFT (servers retrieved in BOTH snapshots)");
  console.log(`    comparable servers ............... ${comparable}`);
  console.log(`    volatile-only change (excluded) .. ${volatileOnly} (${pct(volatileOnly, comparable)})`);
  console.log(`    semanticDefinitionHash changed ... ${defChanged} (${pct(defChanged, comparable)})`);
  console.log(`    changed with NO version bump ..... ${defChangedNoBump} (${pct(defChangedNoBump, comparable)})`);
  console.log(`    tools added ...................... ${totals.added.length}`);
  console.log(`    tools removed .................... ${totals.removed.length}`);
  console.log(`    tools modified ................... ${totals.modified.length}`);
  console.log(`    modified units gaining a flag .... ${totals.gainedFlag.length}`);
  console.log(`    modified units gaining a new URL . ${totals.gainedUrl.length}`);
  for (const c of changedList.slice(0, 40)) console.log(`      - ${c}`);

  if (hours < 6 && defChanged > 0) {
    console.log("");
    console.log("  !! VOLATILITY WARNING: definitions changed over a short interval.");
    console.log("     Treat the servers listed above as nondeterministic and exclude them");
    console.log("     from the RQ2 denominator until the cause is characterized.");
  }
}

main();

import { test } from "node:test";
import assert from "node:assert/strict";
import { computePatch } from "../src/Infrastructure/utils/jsonPatch";
import {
  planVersionPrune,
  reconstructSnapshot,
  type VersionRow,
} from "../src/Infrastructure/repositories/shared/sheetVersionChain";

const states = [{ grade: "5" }, { grade: "6" }, { grade: "7" }, { grade: "8" }];

/** Newest first, the way the repository loads them: one full snapshot, then patches. */
function history(): VersionRow[] {
  return states.map((state, i): VersionRow => ({
    id: i + 1,
    label: `v${i + 1}`,
    snapshot: i === 0 ? state : computePatch(states[i - 1], state),
    parentVersionId: i === 0 ? null : i,
    isFullSnapshot: i === 0,
    createdAt: new Date(2026, 0, i + 1),
    sheet_id: 1,
    assistant_id: 1,
  })).reverse();
}

test("every surviving version stays restorable after the oldest ones are pruned", () => {
  const versions = history();
  const { rewrites, doomedIds } = planVersionPrune(versions, 2);
  assert.deepEqual([...doomedIds].sort(), [1, 2]);

  const survivors = versions
    .filter(v => !doomedIds.includes(v.id))
    .map((v): VersionRow => {
      const rewrite = rewrites.find(r => r.id === v.id);
      return rewrite ? { ...v, snapshot: rewrite.snapshot, isFullSnapshot: true, parentVersionId: null } : v;
    });
  for (const version of survivors) {
    assert.deepEqual(reconstructSnapshot(version, survivors), states[version.id - 1]);
  }
});

test("a chain with a missing parent is reported as broken instead of throwing", () => {
  const versions = history().filter(v => v.id !== 1);
  assert.equal(reconstructSnapshot(versions[0], versions), null);
});

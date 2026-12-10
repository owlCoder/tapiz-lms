import type { Operation } from "fast-json-patch";
import type { sheetVersions } from "../../db/schema";
import { applyPatch } from "../../utils/jsonPatch";

export type VersionRow = typeof sheetVersions.$inferSelect;

/** Full snapshot of `version`, or null when an ancestor it was patched from no longer exists. */
export function reconstructSnapshot(version: VersionRow, versions: VersionRow[]): object | null {
  const byId = new Map(versions.map(row => [row.id, row]));
  const patches: Operation[][] = [];
  let current = version;
  while (!current.isFullSnapshot && current.parentVersionId !== null) {
    const parent = byId.get(current.parentVersionId);
    if (!parent) return null;
    patches.push(current.snapshot as Operation[]);
    current = parent;
  }
  const base = current.snapshot as object;
  return patches.length === 0 ? base : applyPatch(base, patches.reverse().flat());
}

/**
 * What removing the `count` oldest versions takes. A surviving patch whose parent is being removed
 * must first become a full snapshot, otherwise every version built on it can no longer be restored.
 * `newestFirst` is the whole history of one sheet.
 */
export function planVersionPrune(
  newestFirst: VersionRow[],
  count: number,
): { rewrites: { id: number; snapshot: object }[]; doomedIds: number[] } {
  if (count <= 0) return { rewrites: [], doomedIds: [] };
  const doomed = new Set(newestFirst.slice(-count).map(version => version.id));
  const rewrites: { id: number; snapshot: object }[] = [];
  for (const version of newestFirst) {
    if (doomed.has(version.id) || version.isFullSnapshot) continue;
    if (version.parentVersionId === null || !doomed.has(version.parentVersionId)) continue;
    const snapshot = reconstructSnapshot(version, newestFirst);
    if (snapshot !== null) rewrites.push({ id: version.id, snapshot });
  }
  return { rewrites, doomedIds: [...doomed] };
}

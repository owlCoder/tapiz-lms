import * as jsonpatch from "fast-json-patch";
import type { Operation } from "fast-json-patch";

export function computePatch(original: object, updated: object): Operation[] {
  return jsonpatch.compare(original, updated);
}

export function applyPatch<T>(obj: T, patch: Operation[]): T {
  const clone = JSON.parse(JSON.stringify(obj));
  return jsonpatch.applyPatch(clone, patch).newDocument as T;
}

// src/helpers/scoresheet/JsonPatchHelper.ts
import * as jsonpatch from 'fast-json-patch';
import type { Operation } from 'fast-json-patch';

/**
 * Compute JSON Patch from original to new object.
 * Returns an array of patch operations.
 */
export function computePatch(original: object, updated: object): Operation[] {
  return jsonpatch.compare(original, updated);
}

/**
 * Apply a JSON Patch to an object and return the new object.
 * The original object is not mutated.
 */
export function applyPatch<T>(obj: T, patch: Operation[]): T {
  // deep clone to avoid mutation
  const clone = JSON.parse(JSON.stringify(obj));
  const result = jsonpatch.applyPatch(clone, patch).newDocument;
  return result as T;
}
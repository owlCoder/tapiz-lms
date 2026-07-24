import { test } from "node:test";
import assert from "node:assert/strict";
import type { Context } from "hono";

import { computeEtag, isNotModified } from "../src/Presentation/contracts/conditionalGet";

/**
 * Conditional GET is used on the assistant timetable reads. It is not a cache: the handler still
 * runs and still reads current data, so the property that matters most here is that a CHANGED
 * payload can never produce a 304 (which would show a stale timetable after a published change).
 */

function ctxWith(ifNoneMatch?: string): Context {
  return { req: { header: (k: string) => (k === "if-none-match" ? ifNoneMatch : undefined) } } as unknown as Context;
}

test("computeEtag: identical payloads share a tag, changed payloads do not", () => {
  const entries = [{ id: 1, subjectName: "Matematika 2", startTime: "08:15" }];
  assert.equal(computeEtag(entries), computeEtag([{ id: 1, subjectName: "Matematika 2", startTime: "08:15" }]));

  // The whole safety argument rests on this: a moved class must invalidate the validator.
  const moved = [{ id: 1, subjectName: "Matematika 2", startTime: "09:15" }];
  assert.notEqual(computeEtag(entries), computeEtag(moved), "a changed timetable must not reuse its ETag");
});

test("isNotModified: only a genuinely matching validator yields 304", () => {
  const etag = computeEtag([{ id: 1 }]);
  const other = computeEtag([{ id: 2 }]);

  assert.equal(isNotModified(ctxWith(etag), etag), true, "matching tag -> 304");
  assert.equal(isNotModified(ctxWith(other), etag), false, "stale tag -> full 200 body");
  assert.equal(isNotModified(ctxWith(undefined), etag), false, "no header -> full 200 body");
});

test("isNotModified: handles `*`, comma lists and weak/strong forms", () => {
  const etag = computeEtag([{ id: 1 }]);

  assert.equal(isNotModified(ctxWith("*"), etag), true);
  assert.equal(isNotModified(ctxWith(`W/"nomatch", ${etag}`), etag), true, "tag anywhere in the list counts");
  assert.equal(isNotModified(ctxWith(etag.replace("W/", "")), etag), true, "weak comparison ignores the W/ prefix");
});

test("computeEtag: an empty timetable is still a valid, stable validator", () => {
  // An assistant with no classes returns [] — it must not throw or collide with a non-empty list.
  assert.equal(computeEtag([]), computeEtag([]));
  assert.notEqual(computeEtag([]), computeEtag([{ id: 1 }]));
});

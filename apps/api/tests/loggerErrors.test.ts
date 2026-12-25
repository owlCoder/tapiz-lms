import assert from "node:assert/strict";
import test from "node:test";
import { describeError } from "../src/Infrastructure/logging/logger";

test("a logged error keeps its reason", () => {
  const described = describeError(Object.assign(new Error("connect refused"), { code: "ECONNREFUSED" })) as Record<string, unknown>;
  assert.equal(described.message, "connect refused");
  assert.equal(described.code, "ECONNREFUSED");
  assert.equal(describeError("plain"), "plain");
});

test("a failed query is logged without its bound values", () => {
  const error = Object.assign(new Error("Failed query: select ?\nparams: student@example.test"), {
    query: "select ?",
    params: ["student@example.test"],
    cause: new Error("Unknown column"),
  });
  const described = JSON.stringify(describeError(error));
  assert.match(described, /Unknown column/);
  assert.doesNotMatch(described, /student@example\.test/);
});

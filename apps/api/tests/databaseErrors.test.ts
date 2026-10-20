import assert from "node:assert/strict";
import { test } from "node:test";
import { isDuplicateKeyError, isForeignKeyError, isTransactionRetryableError } from "../src/shared/databaseErrors";

test("MySQL error categories survive Drizzle cause wrapping without matching error text", () => {
  assert.equal(isDuplicateKeyError({ cause: { cause: { code: "ER_DUP_ENTRY", errno: 1062 } } }), true);
  assert.equal(isDuplicateKeyError({ message: "ER_DUP_ENTRY" }), false);
  assert.equal(isForeignKeyError({ cause: { errno: 1452 } }), true);
  assert.equal(isTransactionRetryableError({ cause: { code: "ER_LOCK_DEADLOCK" } }), true);
  assert.equal(isTransactionRetryableError({ code: "ER_PARSE_ERROR" }), false);
  assert.equal(isDuplicateKeyError(null), false);
});

test("cyclic or maliciously deep errors cannot cause unbounded traversal", () => {
  const cyclic: { cause?: unknown } = {}; cyclic.cause = cyclic;
  assert.equal(isDuplicateKeyError(cyclic), false);
  let deep: unknown = { code: "ER_DUP_ENTRY" };
  for (let i = 0; i < 10; i++) deep = { cause: deep };
  assert.equal(isDuplicateKeyError(deep), false);
});

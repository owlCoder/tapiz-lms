import { test } from "node:test";
import assert from "node:assert/strict";

import { serializeDates } from "../src/Presentation/contracts/respond";

test("returns the exact same reference for a payload with no Date", () => {
  const payload = { id: 1, name: "x", tags: ["a", "b"], nested: { ok: true } };
  const result = serializeDates(payload);

  assert.equal(result, payload, "no-Date payload must not be cloned");
  assert.equal(result.nested, payload.nested, "untouched nested object must keep its reference");
  assert.equal(result.tags, payload.tags, "untouched array must keep its reference");
});

test("returns a new object/array only along the path containing a Date, converted to ISO string", () => {
  const date = new Date("2026-01-01T00:00:00.000Z");
  const payload = {
    id: 1,
    createdAt: date,
    unrelated: { ok: true },
    items: [{ dueAt: date, label: "a" }, { label: "b" }],
  };

  const result = serializeDates(payload);

  assert.notEqual(result, payload, "payload containing a Date must be a new object");
  assert.equal(result.createdAt, date.toISOString());
  assert.equal(result.unrelated, payload.unrelated, "sibling without a Date must keep its reference");
  assert.notEqual(result.items, payload.items, "array containing a Date descendant must be a new array");
  assert.equal(result.items[0].dueAt, date.toISOString());
  assert.equal(result.items[1], payload.items[1], "array entry without a Date must keep its reference");
});

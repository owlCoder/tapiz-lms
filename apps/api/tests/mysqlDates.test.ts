import assert from "node:assert/strict";
import { test } from "node:test";
import { mysqlDate, mysqlDateOrNull } from "../src/Infrastructure/repositories/shared/mysqlDates";

test("raw MySQL dates are UTC regardless of the host timezone", () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = "Europe/Belgrade";
    assert.equal(mysqlDate("2026-07-20 12:30:40.123456").toISOString(), "2026-07-20T12:30:40.123Z");
    assert.equal(mysqlDate("2026-01-20 12:30:40").toISOString(), "2026-01-20T12:30:40.000Z");
    assert.equal(mysqlDate("2026-07-20T12:30:40.123Z").toISOString(), "2026-07-20T12:30:40.123Z");
    assert.equal(mysqlDate(new Date("2026-07-20T12:30:40Z")).toISOString(), "2026-07-20T12:30:40.000Z");
    assert.equal(mysqlDateOrNull(null), null);
    assert.throws(() => mysqlDate("invalid"), /Invalid MySQL date/);
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { mysqlPoolMetrics } from "../src/Infrastructure/db/poolMetrics";

test("native pool health distinguishes active clients and queued requests without acquiring a connection", () => {
  assert.deepEqual(mysqlPoolMetrics({ pool: { _allConnections: { length: 4 }, _freeConnections: { length: 1 }, _connectionQueue: { length: 2 } } }), { total: 4, active: 3, waiting: 2 });
  assert.deepEqual(mysqlPoolMetrics(null), { total: 0, active: 0, waiting: 0 });
});

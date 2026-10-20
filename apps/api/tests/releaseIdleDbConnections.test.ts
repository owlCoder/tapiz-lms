import assert from "node:assert/strict";
import { after, test } from "node:test";
import { pool, releaseIdleDbConnections } from "../src/Infrastructure/db/index";

type NativeQueue<T> = {
  length: number;
  get(index: number): T | undefined;
  push(item: T): number;
};
type FakeConnection = { destroyCount: number; destroy(): void };

const corePool = (pool as unknown as { pool: EventEmitterPool }).pool;
type EventEmitterPool = {
  _freeConnections: NativeQueue<FakeConnection> & { removeOne(index: number): FakeConnection | undefined };
  _removeIdleTimeoutConnections?: () => void;
  _removeIdleTimeoutConnectionsTimer?: { hasRef?: () => boolean };
  emit(event: string, connection: unknown): boolean;
};
after(async () => pool.end());

function fakeConnection(): FakeConnection {
  return { destroyCount: 0, destroy() { this.destroyCount += 1; } };
}

test("destroys and removes every idle mysql2 RingQueue connection while leaving checked-out clients untouched", async () => {
  const free = corePool._freeConnections;
  assert.equal(free.length, 0, "the offline test must not inherit open pool clients");

  const idleA = fakeConnection();
  const idleB = fakeConnection();
  const idleC = fakeConnection();
  const busy = fakeConnection(); // Checked out: intentionally absent from _freeConnections.
  free.push(idleA);
  free.push(idleB);
  free.push(idleC);

  await releaseIdleDbConnections();

  assert.equal(free.length, 0);
  assert.deepEqual([idleA.destroyCount, idleB.destroyCount, idleC.destroyCount], [1, 1, 1]);
  assert.equal(busy.destroyCount, 0);
  await releaseIdleDbConnections();
  assert.deepEqual([idleA.destroyCount, idleB.destroyCount, idleC.destroyCount], [1, 1, 1]);
});

test("repeated release calls with no idle mysql2 clients are no-ops", async () => {
  assert.equal(corePool._freeConnections.length, 0);
  await releaseIdleDbConnections();
  await releaseIdleDbConnections();
  assert.equal(corePool._freeConnections.length, 0);
});

test("mysql2 keeps periodic idle cleanup active without holding the process open", () => {
  assert.equal(typeof corePool._removeIdleTimeoutConnections, "function");
  assert.equal(corePool._removeIdleTimeoutConnectionsTimer?.hasRef?.(), false);
  corePool._removeIdleTimeoutConnections?.();
  assert.equal(corePool._removeIdleTimeoutConnectionsTimer?.hasRef?.(), false);
});

test("native pool connection query and execute methods receive bounded timeout options and preserve arguments", () => {
  type QueryCall = unknown[];
  const calls: Record<string, QueryCall[]> = { query: [], execute: [] };
  const connection = {
    query(...args: unknown[]) { calls.query.push(args); return "query-result"; },
    execute(...args: unknown[]) { calls.execute.push(args); return "execute-result"; },
  };
  corePool.emit("connection", connection);
  // Every new connection is pinned to UTC before any application query runs.
  assert.equal((calls.query.shift()?.[0] as { sql?: string } | undefined)?.sql, "SET time_zone = '+00:00'");

  const callback = () => {};
  const queryValues = [7, "x"];
  assert.equal((connection as any).query("SELECT ?", queryValues, callback), "query-result");
  assert.deepEqual(calls.query[0], [
    { sql: "SELECT ?", timeout: Number.parseInt(process.env.DB_QUERY_TIMEOUT_MS ?? "8000", 10) },
    queryValues,
    callback,
  ]);
  const queryOptions = { sql: "SELECT 1", nestTables: true };
  (connection as any).query(queryOptions, callback);
  assert.deepEqual(calls.query[1], [
    { ...queryOptions, timeout: Number.parseInt(process.env.DB_QUERY_TIMEOUT_MS ?? "8000", 10) },
    callback,
  ]);

  const originalOptions = { sql: "SELECT ?", rowsAsArray: true };
  const executeValues = [9];
  assert.equal((connection as any).execute(originalOptions, executeValues, callback), "execute-result");
  assert.deepEqual(calls.execute[0], [
    { ...originalOptions, timeout: Number.parseInt(process.env.DB_QUERY_TIMEOUT_MS ?? "8000", 10) },
    executeValues,
    callback,
  ]);
  assert.deepEqual(originalOptions, { sql: "SELECT ?", rowsAsArray: true }, "wrapping must not mutate caller options");
  (connection as any).execute("SELECT 2", callback);
  assert.deepEqual(calls.execute[1], [
    { sql: "SELECT 2", timeout: Number.parseInt(process.env.DB_QUERY_TIMEOUT_MS ?? "8000", 10) },
    callback,
  ]);
});


test("native mysql2 command objects retain their identity and callbacks", () => {
  class NativeCommand { sql = "SELECT 1"; onResult = () => {}; }
  const command = new NativeCommand();
  let received: unknown;
  const connection = {
    query(statement: unknown) { received = statement; return statement; },
    execute(statement: unknown) { received = statement; return statement; },
  };
  corePool.emit("connection", connection);
  assert.equal(connection.query(command), command);
  assert.equal(received, command);
  assert.equal(connection.execute(command), command);
  assert.equal(received, command);
});

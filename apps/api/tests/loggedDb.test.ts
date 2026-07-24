import { test } from "node:test";
import assert from "node:assert/strict";

import { withRepositoryDbLogger } from "../src/Infrastructure/db/loggedDb";
import type { ILogger } from "../src/Domain/ports/ILogger";

/**
 * `withRepositoryDbLogger` wraps every repository's `db` so a failing query is always logged with
 * its repo name — repositories swallow the cause in `catch {}` and return a generic message, so
 * this proxy is the only place the real Postgres error (e.g. 42804) is observable.
 *
 * The cases below pin the two ways it previously went silent:
 *  - drizzle query builders are thenable but NOT `instanceof Promise`, so an `instanceof` check
 *    alone missed every awaited query;
 *  - chain steps (`.where()`, `.limit()`) mutate and return the RAW `this`, dropping the proxy for
 *    the rest of the chain unless it is re-applied.
 * Both regressions surfaced as a bare HTTP 500 with nothing in the logs.
 */

function makeLogger(): { logger: ILogger; errors: string[] } {
  const errors: string[] = [];
  const logger = {
    info() {}, warn() {}, debug() {},
    error(message: string) { errors.push(message); },
  } as unknown as ILogger;
  return { logger, errors };
}

/** Minimal stand-in for a drizzle builder: thenable, and each step mutates and returns `this`. */
function makeFakeBuilder(shouldReject: boolean) {
  return {
    select() { return this; },
    from() { return this; },
    where() { return this; },
    limit() { return this; },
    then(onFulfilled?: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) {
      return shouldReject
        ? Promise.reject(new Error("boom")).catch((e) => (onRejected ? onRejected(e) : Promise.reject(e)))
        : Promise.resolve(["row"]).then(onFulfilled);
    },
  };
}

test("loggedDb: a failing awaited builder chain is logged, not swallowed", async () => {
  const { logger, errors } = makeLogger();
  const db = { select: () => makeFakeBuilder(true) };
  const wrapped = withRepositoryDbLogger(db as never, "TestRepo", logger) as never as typeof db;

  await assert.rejects(async () => {
    await (wrapped.select() as never as PromiseLike<unknown>);
  });
  assert.equal(errors.length, 1, "the rejection must reach the logger exactly once");
  assert.match(errors[0], /TestRepo/, "the log line must name the repository");
});

test("loggedDb: a chain that mutates and returns `this` stays observable to the end", async () => {
  const { logger, errors } = makeLogger();
  const db = { select: () => makeFakeBuilder(true) };
  const wrapped = withRepositoryDbLogger(db as never, "TestRepo", logger) as never as {
    select: () => { from: () => { where: () => { limit: () => PromiseLike<unknown> } } };
  };

  // `.from().where().limit()` each return the raw `this` — the step where the proxy used to be lost.
  await assert.rejects(async () => {
    await wrapped.select().from().where().limit();
  });
  assert.equal(errors.length, 1, "the error must still be logged after several mutating chain steps");
});

test("loggedDb: a successful query logs nothing and still returns its rows", async () => {
  const { logger, errors } = makeLogger();
  const db = { select: () => makeFakeBuilder(false) };
  const wrapped = withRepositoryDbLogger(db as never, "TestRepo", logger) as never as {
    select: () => { from: () => { limit: () => PromiseLike<unknown> } };
  };

  const rows = await wrapped.select().from().limit();
  assert.deepEqual(rows, ["row"], "chaining must not consume or alter the builder's result");
  assert.deepEqual(errors, [], "a successful query must not produce log noise");
});

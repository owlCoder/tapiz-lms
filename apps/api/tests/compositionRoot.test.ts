import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { AppRepositories } from "../src/Infrastructure/di/repositories";
import type { AppServices } from "../src/Infrastructure/di/services";
import type { QuizSubmitFlushService } from "../src/Infrastructure/cache/quizSubmitFlush";

/** Callable proxy: route construction must not invoke infrastructure, but every injected
 * service/repository member remains available to the route closures it creates. */
function dependency(): unknown {
  const callable = () => dependency();
  return new Proxy(callable, {
    apply: () => dependency(),
    get: () => dependency(),
  });
}

test("composition root builds every router from injected dependency boundaries", async () => {
  process.env.JWT_SECRET = "composition-root-test-secret";
  const { buildAppRouters } = await import("../src/Infrastructure/di/buildAppRouters");
  const routers = buildAppRouters(
    dependency() as AppServices,
    dependency() as AppRepositories,
    dependency() as QuizSubmitFlushService,
  );

  const expected = [
    "auth", "attendance", "knowledge", "oauth", "health", "admin", "documents", "decks",
    "billing", "integrations", "courseHealth", "courseDesign",
  ];
  for (const name of expected) {
    assert.ok(routers[name], `missing router registration: ${name}`);
    assert.ok(routers[name] instanceof Hono, `router is not a Hono instance: ${name}`);
    assert.equal(typeof routers[name].fetch, "function", `router is not callable: ${name}`);
  }
  assert.ok(Object.keys(routers).length >= 50, "composition root registered too few routers");
});

test("background worker startup includes attendance and quiz flush workers", async () => {
  const { startWorkers } = await import("../src/Infrastructure/di/container");
  const started: string[] = [];

  startWorkers(
    { startWorker: () => started.push("quiz") },
    () => started.push("attendance"),
  );

  assert.deepEqual(started, ["attendance", "quiz"]);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";

process.env.JWT_SECRET = "test-secret";

const ROLES = ["student", "assistant", "faculty_manager", "super_admin"] as const;

/*
 * The bearer guard for every contract route, checked once from the manifests instead of one
 * hand-written 401/403 test per endpoint: no token is 401, and a role the contract does not list
 * is 403, before the handler (which throws here) can run. Domain-specific denials (ownership, plan
 * features, subject access) stay in the per-domain contract tests.
 */
test("every bearer contract route rejects a missing token (401) and a role it does not allow (403)", async () => {
  const { MANIFESTS } = await import("../src/presentation/openapi/buildOpenApiDocument");
  const { mountContractRouter } = await import("../src/presentation/contracts/mountContractRouter");
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const handlers = new Proxy({}, { get: () => () => { throw new Error("handler must not run"); } });
  const failures: string[] = [];
  let checked = 0;

  for (const manifest of MANIFESTS) {
    const router = new Hono();
    mountContractRouter(router, manifest, handlers as never, { apiKeyService: {} as never });
    const app = new Hono();
    app.onError(errorHandler);
    app.route(manifest.prefix, router);

    for (const route of manifest.routes) {
      if (route.security.type !== "bearer") continue;
      const path = route.path === "/" ? manifest.prefix : `${manifest.prefix}${route.path}`;
      const url = path.replace(/:[A-Za-z0-9_]+/g, "1");
      const method = route.method.toUpperCase();

      const anonymous = await app.request(url, { method });
      if (anonymous.status !== 401) failures.push(`${route.operationId}: no token -> ${anonymous.status}`);

      const denied = ROLES.find((role) => !(route.security.roles as readonly string[]).includes(role));
      if (route.security.roles.length > 0 && denied) {
        const token = jwt.sign({ sub: 1, email: "guard@example.invalid", role: denied }, process.env.JWT_SECRET!);
        const res = await app.request(url, { method, headers: { authorization: `Bearer ${token}` } });
        if (res.status !== 403) failures.push(`${route.operationId}: ${denied} -> ${res.status}`);
      }
      checked++;
    }
  }

  assert.deepEqual(failures, []);
  assert.ok(checked > 100, `expected the whole API surface, checked ${checked} routes`);
});

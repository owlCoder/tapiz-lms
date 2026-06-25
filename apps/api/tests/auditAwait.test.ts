import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";

process.env.JWT_SECRET = "test-secret";

test("faculty manager mutation waits for audit log before responding", async () => {
  const { createFmStudentRouter } = await import("../src/Presentation/routes/faculty-manager/fmStudentRoutes");

  let releaseAudit!: () => void;
  const auditStarted = new Promise<void>((resolve) => {
    releaseAudit = resolve;
  });

  let responseResolved = false;

  const fmService = {
    async activateStudent() {
      return { ok: true as const, value: undefined };
    },
  };

  const auditService = {
    async log() {
      await auditStarted;
    },
  };

  // `createFmStudentRouter` is mounted via `mountContractRouter`, which applies real
  // `authenticate`/`authorize("faculty_manager")` middleware per the route's contract (security
  // is no longer a parent-only `r.use("*", ...)` concern — see facultyManagerRoutes.ts). A fake
  // `c.set("user", ...)` middleware is no longer sufficient; a real signed bearer token is required.
  const token = jwt.sign({ sub: 7, role: "faculty_manager", facultyId: 5 }, process.env.JWT_SECRET as string);

  const app = new Hono();
  app.route("/", createFmStudentRouter(fmService as never, auditService as never));

  const responsePromise = app.request("/students/9/activate", {
    method: "PATCH",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ isActive: true }),
  }).then(async (res) => {
    responseResolved = true;
    return res;
  });

  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(responseResolved, false, "response must stay pending until audit finishes");

  releaseAudit();
  const res = await responsePromise;

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { message: "Status studenta ažuriran" });
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";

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

  const app = new Hono();
  app.use("*", async (c, next) => {
    c.set("user", {
      sub: 7,
      role: "faculty_manager",
      facultyId: 5,
    });
    await next();
  });
  app.route("/", createFmStudentRouter(fmService as never, auditService as never));

  const responsePromise = app.request("/students/9/activate", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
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

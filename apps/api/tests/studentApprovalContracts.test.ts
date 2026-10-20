import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IAuthService } from "../src/Domain/services/auth/IAuthService";
import type { IStudentApprovalService } from "../src/Domain/services/student/IStudentApprovalService";

process.env.JWT_SECRET = "test-secret";

const token = (role: string) => jwt.sign({ sub: 4, role, facultyId: 3 }, process.env.JWT_SECRET as string);

async function buildApp(approval: IStudentApprovalService) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createAuthRouter } = await import("../src/presentation/routes/auth/authRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/auth", createAuthRouter({} as IAuthService, undefined, undefined, undefined, approval));
  return app;
}

test("authApproveStudents: forwards exactly the selected ids for the caller's faculty", async () => {
  let call: unknown;
  const app = await buildApp({ approve: async (actor, ids) => { call = { actor, ids }; return { ok: true, value: { approved: [7], alreadyApproved: [8] } }; } });
  const res = await app.request("/auth/approve-students", {
    method: "POST",
    headers: { authorization: `Bearer ${token("assistant")}`, "content-type": "application/json" },
    body: JSON.stringify({ studentIds: [7, 8] }),
  });
  assert.equal(res.status, 200);
  const body = await res.json() as { approved: number[]; alreadyApproved: number[] };
  assert.deepEqual([body.approved, body.alreadyApproved], [[7], [8]]);
  assert.deepEqual(call, { actor: { id: 4, role: "assistant", facultyId: 3 }, ids: [7, 8] });
});

test("authApproveStudents: students and empty selections are rejected before the service", async () => {
  const app = await buildApp({ approve: async () => { throw new Error("must not be called"); } });
  const send = (role: string, studentIds: number[]) => app.request("/auth/approve-students", {
    method: "POST",
    headers: { authorization: `Bearer ${token(role)}`, "content-type": "application/json" },
    body: JSON.stringify({ studentIds }),
  });
  assert.equal((await send("student", [1])).status, 403);
  assert.equal((await send("faculty_manager", [])).status, 400);
});

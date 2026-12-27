import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "test-secret";

async function ask(role: string, header?: string) {
  const { authenticate, actingFaculty, setActingFacultyLookup } = await import("../src/presentation/middleware/auth");
  setActingFacultyLookup(async (id) => (id === 7 ? { id: 7, universityId: 2 } : null));
  const app = new Hono();
  app.get("/", authenticate, actingFaculty, (c) => c.json({ facultyId: c.get("user").facultyId, universityId: c.get("user").universityId }));
  const token = jwt.sign({ sub: 1, role, facultyId: role === "faculty_manager" ? 3 : null, universityId: role === "faculty_manager" ? 1 : null }, "test-secret");
  const response = await app.request("/", { headers: { authorization: `Bearer ${token}`, ...(header ? { "x-tapiz-faculty": header } : {}) } });
  return { status: response.status, body: await response.json() as { facultyId?: number; universityId?: number } };
}

test("a super admin works inside the faculty the request names", async () => {
  assert.deepEqual(await ask("super_admin", "7"), { status: 200, body: { facultyId: 7, universityId: 2 } });
});

test("a super admin must name a faculty that exists", async () => {
  for (const header of [undefined, "999", "7; drop", "-7"]) {
    assert.equal((await ask("super_admin", header)).status, 400);
  }
});

test("a faculty manager cannot reach another faculty by naming it", async () => {
  assert.deepEqual(await ask("faculty_manager", "7"), { status: 200, body: { facultyId: 3, universityId: 1 } });
});

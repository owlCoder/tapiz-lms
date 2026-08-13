import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";

test("student filter-options route returns distinct sorted values scoped to assistant faculty", async () => {
  process.env.JWT_SECRET = "test-secret";

  const { createStudentRouter } = await import("../src/presentation/routes/student/studentRoutes");

  const service = {
    async getFilterOptions(facultyId: number) {
      assert.equal(facultyId, 22);
      return {
        ok: true as const,
        value: {
          smerOptions: ["AI", "CS"],
          enrollmentYearOptions: [2025, 2024],
        },
      };
    },
  };

  const token = jwt.sign({
    sub: 11,
    email: "assistant@example.com",
    role: "assistant",
    plan: "pro",
    firstName: "Ana",
    lastName: "Asistent",
    universityId: 1,
    universityShortName: "UNI",
    facultyId: 22,
    facultyShortName: "ETF",
    departmentId: null,
    chairId: null,
  }, process.env.JWT_SECRET);

  const app = new Hono();
  app.route("/students", createStudentRouter(service as never));

  const res = await app.request("/students/filter-options", {
    headers: { authorization: `Bearer ${token}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json() as {
    smerOptions: string[];
    enrollmentYearOptions: number[];
  };
  assert.deepEqual(body, {
    smerOptions: ["AI", "CS"],
    enrollmentYearOptions: [2025, 2024],
  });
});

import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { app } from "./app";

const JWT_SECRET = "test-lms-jwt-secret";
const EXPORTS = ["score-sheet", "forms", "exam-registrations"].map((name) => `/api/excel/${name}`);

const originalWarn = console.warn;
const originalError = console.error;

before(() => {
  console.warn = () => {};
  console.error = () => {};
});
after(() => {
  console.warn = originalWarn;
  console.error = originalError;
});
beforeEach(() => {
  process.env.EXCEL_LMS_JWT_SECRET = JWT_SECRET;
  delete process.env.EXCEL_AUTH_MODE;
});

function token(claims: Record<string, unknown> = {}, secret = JWT_SECRET, expiresIn = 300): string {
  return jwt.sign({ sub: 7, role: "assistant", ...claims }, secret, { expiresIn });
}

function post(path: string, bearer?: string) {
  return app.request(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
    },
    body: "{}",
  });
}

describe("every generating route requires an LMS staff token", () => {
  test("the list above covers every POST route of the app", () => {
    const registered = [...new Set(app.routes.filter((r) => r.method === "POST").map((r) => r.path))];
    assert.deepEqual(registered.sort(), [...EXPORTS].sort());
  });

  for (const path of EXPORTS) {
    test(`${path}`, async () => {
      assert.equal((await post(path)).status, 401, "anonymous");
      assert.equal((await post(path, token({}, "other"))).status, 401, "wrong secret");
      assert.equal((await post(path, token({}, JWT_SECRET, -10))).status, 401, "expired");
      assert.equal((await post(path, token({ temp: true }))).status, 401, "2FA enrollment token");
      assert.equal((await post(path, token({ role: "student" }))).status, 403, "student");
      // 400 is the schema refusing the empty body, which is past authentication.
      assert.equal((await post(path, token())).status, 400, "assistant");
    });
  }

  test("rejects a valid token while EXCEL_LMS_JWT_SECRET is not set", async () => {
    delete process.env.EXCEL_LMS_JWT_SECRET;
    assert.equal((await post(EXPORTS[0]!, token())).status, 401);
  });

  test("EXCEL_AUTH_MODE=report lets an anonymous export through", async () => {
    process.env.EXCEL_AUTH_MODE = "report";
    assert.equal((await post(EXPORTS[0]!)).status, 400);
  });
});

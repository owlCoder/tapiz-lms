import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { app } from "./app";

const JWT_SECRET = "test-lms-jwt-secret";
const SERVICE_SECRET = "test-service-secret";

const STAFF_EXPORTS = [
  "stats", "scoresheet", "attendances", "roster", "forms",
  "sessions", "question-bank", "quiz-scores", "teams",
].map((name) => `/api/pdf/${name}`);
const TRANSCRIPT = "/api/pdf/transcript";
const SERVER_ONLY = ["invoice", "timetable", "room-occupancy", "academic-calendar"].map(
  (name) => `/api/pdf/${name}`,
);

const originalWarn = console.warn;
const originalError = console.error;
const warnings: string[] = [];

before(() => {
  console.warn = (message: unknown) => { warnings.push(String(message)); };
  console.error = () => {};
});
after(() => {
  console.warn = originalWarn;
  console.error = originalError;
});
beforeEach(() => {
  process.env.PDF_LMS_JWT_SECRET = JWT_SECRET;
  process.env.PDF_SERVICE_SECRET = SERVICE_SECRET;
  delete process.env.PDF_AUTH_MODE;
  warnings.length = 0;
});

function token(claims: Record<string, unknown> = {}, options: jwt.SignOptions = { expiresIn: "5m" }): string {
  return jwt.sign(
    { sub: 7, role: "assistant", firstName: "Test", lastName: "Osoba", ...claims },
    JWT_SECRET,
    options,
  );
}

const bearer = (value: string) => ({ authorization: `Bearer ${value}` });

function post(path: string, headers: Record<string, string> = {}, body: unknown = {}) {
  return app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const transcriptBody = {
  student: { name: "Neko Drugi", indexNumber: "1/2000" },
  subjects: [{
    subjectName: "Probni predmet", subjectCode: "PP", sheetCount: 1,
    attendedAllTime: 1, totalSessionsAllTime: 2,
    examsRegistered: 0, examsPassed: 0, examsUpcoming: 0,
  }],
};

describe("every generating route requires a caller", () => {
  test("the lists above cover every POST route of the app", () => {
    const registered = [...new Set(app.routes.filter((r) => r.method === "POST").map((r) => r.path))];
    assert.deepEqual(registered.sort(), [...STAFF_EXPORTS, TRANSCRIPT, ...SERVER_ONLY].sort());
  });

  for (const path of [...STAFF_EXPORTS, TRANSCRIPT, ...SERVER_ONLY]) {
    test(`${path} rejects an anonymous request and a wrong secret`, async () => {
      assert.equal((await post(path)).status, 401);
      assert.equal((await post(path, { "x-api-secret": "wrong" })).status, 401);
    });
  }
});

describe("token verification", () => {
  const rejected: Array<[string, () => string]> = [
    ["signed with another secret", () => jwt.sign({ sub: 7, role: "assistant" }, "other", { expiresIn: "5m" })],
    ["unsigned (alg none)", () => jwt.sign({ sub: 7, role: "assistant" }, "", { algorithm: "none", expiresIn: "5m" })],
    ["expired", () => token({}, { expiresIn: -10 })],
    ["without an expiry", () => token({}, {})],
    ["the 2FA enrollment token", () => token({ temp: true })],
    ["a refresh token", () => token({ tokenUse: "refresh" })],
    ["an OAuth access token (string sub, no role)", () => token({ sub: "student:7", role: undefined })],
    ["a student QR token (no role)", () => token({ role: undefined, purpose: "student-qr" })],
    ["an unknown role", () => token({ role: "guest" })],
  ];

  for (const [name, make] of rejected) {
    test(`rejects a token ${name}`, async () => {
      assert.equal((await post(STAFF_EXPORTS[0]!, bearer(make()))).status, 401);
    });
  }

  test("rejects a valid token while PDF_LMS_JWT_SECRET is not set", async () => {
    delete process.env.PDF_LMS_JWT_SECRET;
    assert.equal((await post(STAFF_EXPORTS[0]!, bearer(token()))).status, 401);
  });
});

describe("roles", () => {
  for (const role of ["assistant", "faculty_manager", "super_admin"]) {
    test(`${role} passes the staff exports`, async () => {
      for (const path of STAFF_EXPORTS) {
        // 400 is the schema refusing the empty body, which is past authentication.
        assert.equal((await post(path, bearer(token({ role })))).status, 400, path);
      }
    });

    test(`${role} cannot produce a transcript`, async () => {
      assert.equal((await post(TRANSCRIPT, bearer(token({ role })), transcriptBody)).status, 403);
    });
  }

  test("a student is refused on every staff export", async () => {
    for (const path of STAFF_EXPORTS) {
      assert.equal((await post(path, bearer(token({ role: "student" })))).status, 403, path);
    }
  });

  test("a user token does not open the server-to-server routes", async () => {
    for (const path of SERVER_ONLY) {
      assert.equal((await post(path, bearer(token({ role: "super_admin" })))).status, 401, path);
    }
  });

  test("a student's transcript carries the name from the token, not the posted one", async () => {
    const response = await post(TRANSCRIPT, bearer(token({ role: "student" })), transcriptBody);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "application/pdf");
    const disposition = response.headers.get("content-disposition") ?? "";
    assert.match(disposition, /uverenje_Test_Osoba_/);
    assert.doesNotMatch(disposition, /Neko/);
  });

  test("a student token without a name gets no transcript", async () => {
    const nameless = token({ role: "student", firstName: undefined, lastName: undefined });
    assert.equal((await post(TRANSCRIPT, bearer(nameless), transcriptBody)).status, 403);
  });
});

describe("server-to-server and browser transport", () => {
  test("x-api-secret is accepted on the export routes", async () => {
    for (const path of [...STAFF_EXPORTS, TRANSCRIPT]) {
      assert.equal((await post(path, { "x-api-secret": SERVICE_SECRET })).status, 400, path);
    }
  });

  test("the CORS preflight allows the Authorization header without credentials", async () => {
    const response = await app.request(TRANSCRIPT, {
      method: "OPTIONS",
      headers: {
        origin: "http://localhost:5173",
        "access-control-request-method": "POST",
        "access-control-request-headers": "authorization,content-type",
      },
    });
    assert.equal(response.status, 204);
    assert.match(response.headers.get("access-control-allow-headers") ?? "", /authorization/i);
  });
});

describe("PDF_AUTH_MODE=report (rollout only)", () => {
  beforeEach(() => { process.env.PDF_AUTH_MODE = "report"; });

  test("lets an anonymous export through and logs it", async () => {
    assert.equal((await post(STAFF_EXPORTS[0]!)).status, 400);
    assert.match(warnings.join("\n"), /would reject 401 \/api\/pdf\/stats: no bearer token/);
  });

  test("never opens the server-to-server routes", async () => {
    for (const path of SERVER_ONLY) assert.equal((await post(path)).status, 401, path);
  });

  test("still names a signed-in student's transcript from the token", async () => {
    const response = await post(TRANSCRIPT, bearer(token({ role: "student" })), transcriptBody);
    assert.match(response.headers.get("content-disposition") ?? "", /uverenje_Test_Osoba_/);
  });

  test("any other value of the variable enforces", async () => {
    process.env.PDF_AUTH_MODE = "off";
    assert.equal((await post(STAFF_EXPORTS[0]!)).status, 401);
  });
});

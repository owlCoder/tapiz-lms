/**
 * End-to-end smoke suite over the three flows that must never break (#196).
 *
 * Unlike everything in `tests/`, this does not mount routers with stubbed services. It talks
 * to a running API over HTTP, against a database holding the synthetic demo fixtures from
 * `npm run seed:demo` (a separate local demo database, never the migrated `tapiz_app` database), and
 * exercises: a student logging in, scanning a QR code to mark attendance, and an assistant
 * writing a grade into a score sheet.
 *
 * ## Why HTTP rather than a browser
 *
 * The obvious reading of "E2E smoke suite" is Playwright driving a real browser. That was
 * considered and deliberately not done. The failures this suite exists to catch — a contract
 * response shape drifting, a role check inverting, a scan being silently rejected, a cell
 * write not persisting — all live at the API boundary, and every one of them is caught here.
 * A browser layer would add a large binary download to CI and a class of flake (waiting on
 * selectors and animations) in exchange for also asserting that buttons are clickable. That
 * trade is worth making once there is a UI regression it would have caught; it is not worth
 * making preemptively.
 *
 * ## Running it
 *
 *   1. npm run seed:demo     # once, against a separate local or dev demo database
 *   2. npm run dev           # in another shell
 *   3. npm run test:e2e
 *
 * Excluded from `npm test` on purpose: that suite must stay hermetic and runnable with no
 * server and no database. This one needs both, so a developer opts into it.
 *
 * ## On mutation
 *
 * These tests write real rows: attendance for the students they sign in as, and a value into
 * one score-sheet cell. That is the point — a scan that does not persist is the bug being
 * looked for. The seed is idempotent, so `npm run seed:demo:reset && npm run seed:demo`
 * restores a clean fixture. Each flow uses a different student so repeated local runs do not
 * interfere with each other.
 */
import "dotenv/config";
import { test, before } from "node:test";
import assert from "node:assert/strict";

/**
 * Defaults derived from the app rather than hardcoded: everything mounts under `/api`
 * (`new Hono().basePath("/api")`) and the server binds to `PORT`. Both overridable for CI.
 */
const BASE_URL = (
  process.env.E2E_BASE_URL ?? `http://localhost:${process.env.PORT ?? 3001}/api`
).replace(/\/$/, "");

const DEMO_DOMAIN = "demo.tapiz.local";
const DEMO_PASSWORD = process.env.E2E_DEMO_PASSWORD ?? "DemoLozinka123!";

/** Seeded live session token for the first demo subject. See scripts/seed-demo.ts. */
const LIVE_QR_TOKEN = "demo-p1-live";
const DEMO_SUBJECT_CODE = "DEMO-P1";

interface Response {
  status: number;
  body: any;
}

async function call(
  method: string,
  path: string,
  options: { token?: string; body?: unknown } = {},
): Promise<Response> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  });
  const text = await res.text();
  let body: unknown;
  try {
    body = text === "" ? null : JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

async function login(email: string): Promise<string> {
  const res = await call("POST", "/auth/login", {
    body: { email, password: DEMO_PASSWORD },
  });
  assert.equal(
    res.status,
    200,
    `login failed for ${email} (${res.status}): ${JSON.stringify(res.body)}`,
  );
  const token = res.body?.token;
  assert.ok(typeof token === "string" && token.length > 0, "login returned no token");
  return token;
}

/** These endpoints return bare arrays; the helper tolerates an envelope in case that changes. */
function asList(body: unknown): any[] {
  if (Array.isArray(body)) return body;
  const data = (body as any)?.data;
  return Array.isArray(data) ? data : [];
}

/**
 * Fails loudly and early if the preconditions are not met.
 *
 * Without this, a missing server or an unseeded database surfaces as a wall of unrelated
 * assertion failures and the real cause ("you forgot step 1") is buried.
 */
before(async () => {
  let reachable = false;
  try {
    reachable = (await fetch(`${BASE_URL}/health`)).ok;
  } catch {
    reachable = false;
  }
  assert.ok(
    reachable,
    `No API at ${BASE_URL}. Start it with \`npm run dev\`, or set E2E_BASE_URL.`,
  );

  const probe = await call("POST", "/auth/login", {
    body: { email: `student01@${DEMO_DOMAIN}`, password: DEMO_PASSWORD },
  });
  assert.equal(
    probe.status,
    200,
    "Demo accounts are missing or the password differs. Run `npx tsx apps/api/scripts/modernization/npm run seed:demo (separate local demo database)` first.",
  );
});

// ── Flow 1: login ─────────────────────────────────────────────────────────────

test("login: a seeded student signs in and receives a JWT", async () => {
  const token = await login(`student01@${DEMO_DOMAIN}`);
  assert.equal(token.split(".").length, 3, "expected a three-part JWT");
});

test("login: a seeded assistant signs in", async () => {
  const token = await login(`nastavnik@${DEMO_DOMAIN}`);
  assert.equal(token.split(".").length, 3);
});

/**
 * A faculty manager is deliberately NOT handed a session token here.
 *
 * `FacultyManagerLoginStrategy` gates on `!manager.totpSecret`, so a privileged account with
 * no TOTP secret is forced into setup and receives a short-lived `tempToken` instead. The
 * seed cannot pre-enroll TOTP (that requires an authenticator), so this asserts the gate
 * holds rather than working around it: a change that let a privileged account skip straight
 * to a full token would be a security regression, and this is the test that would catch it.
 */
test("login: a privileged account with no TOTP secret is forced into setup, not signed in", async () => {
  const res = await call("POST", "/auth/login", {
    body: { email: `uprava@${DEMO_DOMAIN}`, password: DEMO_PASSWORD },
  });

  assert.equal(res.status, 200);
  assert.equal(res.body?.requiresTotpSetup, true, "faculty manager must be sent to TOTP setup");
  assert.equal(res.body?.role, "faculty_manager");
  assert.ok(res.body?.tempToken, "expected a temp token for the setup step");
  assert.ok(!res.body?.token, "a setup-gated login must not return a session token");
});

test("login: a wrong password is rejected", async () => {
  const res = await call("POST", "/auth/login", {
    body: { email: `student01@${DEMO_DOMAIN}`, password: "not-the-password" },
  });
  assert.equal(res.status, 401);
});

/**
 * A wrong password and an unknown account must be indistinguishable, or the endpoint becomes
 * an account-enumeration oracle.
 */
test("login: an unknown account is rejected exactly like a wrong password", async () => {
  const unknown = await call("POST", "/auth/login", {
    body: { email: `nobody@${DEMO_DOMAIN}`, password: DEMO_PASSWORD },
  });
  const wrongPassword = await call("POST", "/auth/login", {
    body: { email: `student01@${DEMO_DOMAIN}`, password: "not-the-password" },
  });
  assert.equal(unknown.status, wrongPassword.status);
  assert.deepEqual(unknown.body, wrongPassword.body);
});

// ── Flow 2: QR attendance scan ────────────────────────────────────────────────

test("scan: a student marks attendance on the live session", async () => {
  const token = await login(`student06@${DEMO_DOMAIN}`);
  const { sessionId } = await liveSession(token);

  const scan = await call("POST", "/attendance/scan", {
    token,
    body: { sessionId, token: LIVE_QR_TOKEN },
  });

  // 409 means this student already scanned on an earlier local run, which is still a pass:
  // the flow reached the dedup check rather than failing to route, authenticate or validate.
  assert.ok(
    scan.status === 200 || scan.status === 409,
    `scan failed (${scan.status}): ${JSON.stringify(scan.body)}`,
  );
  if (scan.status === 200) {
    assert.ok(scan.body?.recordedAt, "a successful scan must report when it was recorded");
  }
});

/**
 * The second scan must be refused cleanly. `attendances` is uniquely indexed on
 * (student_id, session_id), so a regression here surfaces as a 500 on what is, for a student
 * with a flaky camera, an entirely normal double-tap.
 */
test("scan: scanning twice is refused with 409 rather than crashing", async () => {
  const token = await login(`student07@${DEMO_DOMAIN}`);
  const { sessionId } = await liveSession(token);

  const first = await call("POST", "/attendance/scan", {
    token,
    body: { sessionId, token: LIVE_QR_TOKEN },
  });
  assert.ok(first.status === 200 || first.status === 409, `first scan: ${first.status}`);

  const second = await call("POST", "/attendance/scan", {
    token,
    body: { sessionId, token: LIVE_QR_TOKEN },
  });
  assert.equal(
    second.status,
    409,
    `a repeat scan must be a clean 409: ${JSON.stringify(second.body)}`,
  );
});

test("scan: a bad QR token is rejected", async () => {
  const token = await login(`student08@${DEMO_DOMAIN}`);
  const { sessionId } = await liveSession(token);
  const res = await call("POST", "/attendance/scan", {
    token,
    body: { sessionId, token: "not-a-real-qr-token" },
  });
  assert.ok(res.status >= 400 && res.status < 500, `expected 4xx, got ${res.status}`);
});

test("scan: an unauthenticated scan is rejected", async () => {
  const res = await call("POST", "/attendance/scan", {
    body: { sessionId: 1, token: LIVE_QR_TOKEN },
  });
  assert.equal(res.status, 401);
});

/** Scanning is a student action; an assistant token reaching it means the role check is off. */
test("scan: an assistant token cannot scan", async () => {
  const token = await login(`nastavnik@${DEMO_DOMAIN}`);
  const res = await call("POST", "/attendance/scan", {
    token,
    body: { sessionId: 1, token: LIVE_QR_TOKEN },
  });
  assert.ok(res.status === 401 || res.status === 403, `expected 401/403, got ${res.status}`);
});

/**
 * Students must not be able to read QR tokens: anyone holding one could mark attendance
 * without being in the room, which is the entire threat model of the feature.
 */
test("scan: the student session listing does not expose QR tokens", async () => {
  const token = await login(`student09@${DEMO_DOMAIN}`);
  const subjectId = await demoSubjectId(token);
  const res = await call("GET", `/sessions/student?subjectId=${subjectId}`, { token });

  assert.equal(res.status, 200);
  // Prove the listing actually returned the session before concluding the token is absent.
  // Without this, a regression that makes the endpoint return `[]` would pass: an empty body
  // contains no token, so the leak check would be satisfied by the listing being broken.
  const sessions = res.body as { id: number }[];
  assert.ok(Array.isArray(sessions), "the student session listing must return an array");
  assert.ok(sessions.length > 0, "the seeded live session must be visible to an enrolled student");
  assert.ok(!JSON.stringify(res.body).includes(LIVE_QR_TOKEN), "QR token leaked to a student");
});

// ── Flow 3: grading ───────────────────────────────────────────────────────────

test("grade: an assistant writes into the empty final-exam cell and it persists", async () => {
  const token = await login(`nastavnik@${DEMO_DOMAIN}`);

  const subjects = await call("GET", "/subjects/my", { token });
  assert.equal(subjects.status, 200, `listing subjects failed: ${JSON.stringify(subjects.body)}`);
  const subject = asList(subjects.body).find((s) => String(s.code ?? "").startsWith("DEMO-"));
  assert.ok(subject, "no demo subject found — run `npx tsx apps/api/scripts/modernization/npm run seed:demo (separate local demo database)`");

  const sheets = await call("GET", `/score-sheets?subjectId=${subject.id}`, { token });
  assert.equal(sheets.status, 200, `listing sheets failed: ${JSON.stringify(sheets.body)}`);
  const sheet = asList(sheets.body)[0];
  assert.ok(sheet, "no demo score sheet found — run `npx tsx apps/api/scripts/modernization/npm run seed:demo (separate local demo database)`");

  const detail = await call("GET", `/score-sheets/${sheet.id}`, { token });
  assert.equal(detail.status, 200, `loading sheet failed: ${JSON.stringify(detail.body)}`);
  const data = detail.body?.data ?? detail.body;

  const columns = data?.columns ?? [];
  const rows = data?.rows ?? [];
  assert.ok(columns.length > 0 && rows.length > 0, "demo sheet has no columns or rows");

  // The seed leaves the last column blank precisely so this write has a target.
  const target = [...columns].sort((a: any, b: any) => a.position - b.position).at(-1);
  const row = rows[0];

  const value = String(20 + Math.floor(Math.random() * 20));
  const write = await call("PUT", "/score-sheets/cells", {
    token,
    body: { rowId: row.id, columnId: target.id, value },
  });
  assert.equal(write.status, 200, `cell write failed: ${JSON.stringify(write.body)}`);

  // Read back. A write that returns 200 without persisting is the failure worth catching.
  const after = await call("GET", `/score-sheets/${sheet.id}`, { token });
  const afterData = after.body?.data ?? after.body;
  const afterRow = (afterData?.rows ?? []).find((r: any) => r.id === row.id);
  assert.ok(afterRow, "row disappeared after the write");
  assert.equal(
    String(afterRow.computedCells?.[String(target.id)]),
    value,
    "cell value did not persist",
  );
});

test("grade: a student token cannot write a grade", async () => {
  const token = await login(`student01@${DEMO_DOMAIN}`);
  const res = await call("PUT", "/score-sheets/cells", {
    token,
    body: { rowId: 1, columnId: 1, value: "40" },
  });
  assert.ok(res.status === 401 || res.status === 403, `expected 401/403, got ${res.status}`);
});

test("grade: an unauthenticated write is rejected", async () => {
  const res = await call("PUT", "/score-sheets/cells", {
    body: { rowId: 1, columnId: 1, value: "40" },
  });
  assert.equal(res.status, 401);
});

// ── Fixture lookup ────────────────────────────────────────────────────────────

/**
 * Resolves the seeded demo subject for a student.
 *
 * Serial ids differ between databases, so an id baked in here would pass on the machine it
 * was written on and fail everywhere else.
 */
async function demoSubjectId(token: string): Promise<number> {
  const res = await call("GET", "/subjects/enrolled", { token });
  assert.equal(res.status, 200, `listing enrolled subjects failed: ${res.status}`);
  const subject = asList(res.body).find((s) => s.code === DEMO_SUBJECT_CODE);
  assert.ok(subject, `${DEMO_SUBJECT_CODE} not found — run \`npx tsx apps/api/scripts/modernization/npm run seed:demo (separate local demo database)\``);
  return Number(subject.id);
}

/**
 * Finds the live session for the demo subject.
 *
 * Resolved through the student's own session listing rather than by id, so the fixture is
 * located the same way the app locates it. The listing deliberately omits `qrToken`, so the
 * token comes from the seed constant above; that asymmetry is the feature working correctly,
 * not a gap in the test.
 */
async function liveSession(token: string): Promise<{ subjectId: number; sessionId: number }> {
  const subjectId = await demoSubjectId(token);
  const res = await call("GET", `/sessions/student?subjectId=${subjectId}`, { token });
  assert.equal(res.status, 200, `listing sessions failed: ${JSON.stringify(res.body)}`);

  const live = asList(res.body).find((s) => s.isActive === true);
  assert.ok(live, "no active seeded session found — run `npx tsx apps/api/scripts/modernization/npm run seed:demo (separate local demo database)`");
  return { subjectId, sessionId: Number(live.id) };
}

import { test, describe, mock, before, beforeEach } from "node:test";
import type { Hono } from "hono";
import assert from "node:assert/strict";
import {
  createFakeTransporter,
  delegatingTransporter,
  jsonPost,
  mailerMock,
  type FakeTransporter,
} from "../test/fakeTransporter.js";

// See the note in sendStudentCredentialsBatchRoute.test.ts: the throttle's own arithmetic is tested
// with an injected sleep; here pacing is switched off so the route tests spend no wall time.
process.env.MAIL_SEND_DELAY_MS = "0";

let transporter: FakeTransporter;
let staffRouter: Hono;
let studentRouter: Hono;

before(async () => {
  mock.module("../core/mailer.ts", mailerMock(delegatingTransporter(() => transporter)));

  ({ sendStaffDigestBatchRouter: staffRouter } = await import("./sendStaffDigestBatchRoute.js"));
  ({ sendStudentDigestBatchRouter: studentRouter } = await import(
    "./sendStudentDigestBatchRoute.js"
  ));
});

beforeEach(() => {
  transporter = createFakeTransporter();
});

// ── Staff digest ────────────────────────────────────────────────────────────

function staffRecipient(to: string) {
  return {
    to,
    subjects: [
      { subjectName: "Analiza 1", totalSessions: 12, avgAttendancePct: 78, studentsAtRiskCount: 4 },
    ],
  };
}

async function postStaff(body: unknown): Promise<Response> {
  return staffRouter.request("/", jsonPost(body));
}

describe("POST send-staff-digest-batch", () => {
  test("sends one message per recipient", async () => {
    const addresses = ["a@example.ac.rs", "b@example.ac.rs", "c@example.ac.rs"];

    const res = await postStaff({ cadence: "weekly", recipients: addresses.map(staffRecipient) });

    assert.equal(res.status, 200);
    assert.equal((await res.json() as { sent: number }).sent, 3);
    assert.deepEqual(transporter.sent.map((m) => m.to), addresses);
  });

  test("a failed send does not abort the rest of the batch", async () => {
    const addresses = ["a@example.ac.rs", "b@example.ac.rs", "c@example.ac.rs"];
    transporter = createFakeTransporter({ failFor: ["a@example.ac.rs"] });

    const res = await postStaff({ cadence: "daily", recipients: addresses.map(staffRecipient) });

    assert.equal(res.status, 200);
    const body = (await res.json()) as { sent: number; failed: { to: string }[] };
    assert.equal(body.sent, 2);
    assert.deepEqual(body.failed.map((f) => f.to), ["a@example.ac.rs"]);
    // The failure was the very first recipient — the remaining two must still have been attempted.
    assert.deepEqual(transporter.attempted, addresses);
  });

  test("rejects an unknown cadence", async () => {
    for (const cadence of ["monthly", undefined, ""]) {
      const res = await postStaff({ cadence, recipients: [staffRecipient("a@example.ac.rs")] });
      assert.equal(res.status, 400);
      assert.equal((await res.json() as { error: string }).error, "Invalid cadence");
    }
    assert.equal(transporter.sent.length, 0);
  });

  test("rejects a recipient with no subjects rather than mailing a blank digest", async () => {
    const res = await postStaff({
      cadence: "weekly",
      recipients: [{ to: "a@example.ac.rs", subjects: [] }],
    });

    assert.equal(res.status, 400);
    assert.equal((await res.json() as { error: string }).error, "Empty digest");
    assert.equal(transporter.sent.length, 0);
  });

  test("rejects a malformed email and more than 100 recipients", async () => {
    const bad = await postStaff({ cadence: "weekly", recipients: [staffRecipient("nope")] });
    assert.equal(bad.status, 400);
    assert.equal((await bad.json() as { error: string }).error, "Invalid email format");

    const tooMany = await postStaff({
      cadence: "weekly",
      recipients: Array.from({ length: 101 }, (_, i) => staffRecipient(`s${i}@example.ac.rs`)),
    });
    assert.equal(tooMany.status, 400);
    assert.equal((await tooMany.json() as { error: string }).error, "Too many recipients");
  });

  test("uses a cadence-specific subject line", async () => {
    await postStaff({ cadence: "daily", recipients: [staffRecipient("a@example.ac.rs")] });
    assert.match(transporter.sent[0].subject ?? "", /Dnevni pregled nastave$/);

    transporter = createFakeTransporter();
    await postStaff({ cadence: "weekly", recipients: [staffRecipient("a@example.ac.rs")] });
    assert.match(transporter.sent[0].subject ?? "", /Nedeljni izveštaj prisustva$/);
  });
});

// ── Student digest ──────────────────────────────────────────────────────────

function studentRecipient(to: string, overrides: Record<string, unknown> = {}) {
  return {
    to,
    firstName: "Ana",
    deadlines: [
      { subjectName: "Analiza 1", title: "Kolokvijum 1", closesAt: "2026-08-01T10:00:00.000Z" },
    ],
    grades: [],
    ...overrides,
  };
}

async function postStudent(body: unknown): Promise<Response> {
  return studentRouter.request("/", jsonPost(body));
}

describe("POST send-student-digest-batch", () => {
  test("sends one message per recipient", async () => {
    const addresses = ["a@example.ac.rs", "b@example.ac.rs"];

    const res = await postStudent({
      cadence: "daily",
      recipients: addresses.map((to) => studentRecipient(to)),
    });

    assert.equal(res.status, 200);
    assert.equal((await res.json() as { sent: number }).sent, 2);
    assert.deepEqual(transporter.sent.map((m) => m.to), addresses);
  });

  test("a failed send does not abort the rest of the batch", async () => {
    const addresses = ["a@example.ac.rs", "b@example.ac.rs", "c@example.ac.rs"];
    transporter = createFakeTransporter({ failFor: ["b@example.ac.rs"] });

    const res = await postStudent({
      cadence: "weekly",
      recipients: addresses.map((to) => studentRecipient(to)),
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as { sent: number; failed: { to: string }[] };
    assert.equal(body.sent, 2);
    assert.deepEqual(body.failed.map((f) => f.to), ["b@example.ac.rs"]);
    assert.deepEqual(transporter.attempted, addresses);
  });

  test("accepts a recipient with only grades and nothing due", async () => {
    const res = await postStudent({
      cadence: "weekly",
      recipients: [
        studentRecipient("a@example.ac.rs", {
          deadlines: [],
          grades: [{ subjectName: "Analiza 1", columnName: "Kolokvijum", points: 18, maxPoints: 20 }],
        }),
      ],
    });

    assert.equal(res.status, 200);
    assert.equal(transporter.sent.length, 1);
  });

  test("rejects a recipient with nothing to report", async () => {
    const res = await postStudent({
      cadence: "daily",
      recipients: [studentRecipient("a@example.ac.rs", { deadlines: [], grades: [] })],
    });

    assert.equal(res.status, 400);
    assert.equal((await res.json() as { error: string }).error, "Empty digest");
    assert.equal(transporter.sent.length, 0);
  });

  test("rejects an unknown cadence, a bad email and a missing firstName", async () => {
    const cadence = await postStudent({
      cadence: "hourly",
      recipients: [studentRecipient("a@example.ac.rs")],
    });
    assert.equal(cadence.status, 400);
    assert.equal((await cadence.json() as { error: string }).error, "Invalid cadence");

    const email = await postStudent({ cadence: "daily", recipients: [studentRecipient("nope")] });
    assert.equal(email.status, 400);
    assert.equal((await email.json() as { error: string }).error, "Invalid email format");

    const name = await postStudent({
      cadence: "daily",
      recipients: [studentRecipient("a@example.ac.rs", { firstName: "" })],
    });
    assert.equal(name.status, 400);
    assert.match((await name.json() as { details: string }).details, /firstName/);

    assert.equal(transporter.sent.length, 0);
  });

  test("rejects more than 100 recipients", async () => {
    const res = await postStudent({
      cadence: "daily",
      recipients: Array.from({ length: 101 }, (_, i) => studentRecipient(`s${i}@example.ac.rs`)),
    });

    assert.equal(res.status, 400);
    assert.equal((await res.json() as { error: string }).error, "Too many recipients");
    assert.equal(transporter.sent.length, 0);
  });
});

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

/*
 * Pacing is real code with real timers, and this file exercises the route end to end rather than the
 * throttle in isolation. `MAIL_SEND_DELAY_MS=0` is the documented "pacing disabled" value the
 * throttle already supports, so the suite stays fast without the route being changed for testing.
 * The pacing arithmetic itself is covered in `src/utils/sendThrottle.test.ts` with an injected sleep.
 */
process.env.MAIL_SEND_DELAY_MS = "0";

const LOGIN_URL = "https://tapizlms.stative.nl/login";
const SET_PASSWORD_LINK = "https://tapizlms.stative.nl/auth/set-password?token=abc123def456";

let transporter: FakeTransporter;
let router: Hono;

/** Swaps the transporter the route resolves per request, so each test gets a clean recorder. */
function useTransporter(next: FakeTransporter): void {
  transporter = next;
}

before(async () => {
  mock.module("../core/mailer.ts", mailerMock(delegatingTransporter(() => transporter)));

  ({ sendStudentCredentialsBatchRouter: router } = await import(
    "./sendStudentCredentialsBatchRoute.js"
  ));
});

beforeEach(() => {
  useTransporter(createFakeTransporter());
});

/** One valid recipient, overridable per test. */
function recipient(overrides: Record<string, unknown> = {}) {
  return {
    to: "ana.anic@student.example.ac.rs",
    firstName: "Ana",
    setPasswordLink: SET_PASSWORD_LINK,
    ...overrides,
  };
}

async function post(body: unknown): Promise<Response> {
  return router.request("/", jsonPost(body));
}

function validBody(recipients: unknown[]): Record<string, unknown> {
  return { loginUrl: LOGIN_URL, recipients };
}

describe("POST send-student-credentials-batch — accepted credential keys", () => {
  test("accepts the new setPasswordLink key holding a URL", async () => {
    const res = await post(validBody([recipient()]));

    assert.equal(res.status, 200);
    assert.equal(transporter.sent.length, 1);
    assert.ok(transporter.sent[0].html?.includes(SET_PASSWORD_LINK));
  });

  test("accepts the legacy temporaryPassword key holding a URL", async () => {
    // This is what the caller sends today, before step 2 of the rollout ships.
    const res = await post(
      validBody([recipient({ setPasswordLink: undefined, temporaryPassword: SET_PASSWORD_LINK })]),
    );

    assert.equal(res.status, 200);
    assert.equal(transporter.sent.length, 1);
    assert.ok(transporter.sent[0].html?.includes(SET_PASSWORD_LINK));
  });

  test("accepts the legacy key holding a real password, not a URL", async () => {
    // An older caller may still generate an actual temporary password. Validating the legacy key as
    // a URL would reject every one of those sends, so it is only presence-checked.
    const res = await post(
      validBody([recipient({ setPasswordLink: undefined, temporaryPassword: "Xk7!pQ2r" })]),
    );

    assert.equal(res.status, 200);
    assert.equal(transporter.sent.length, 1);
  });

  test("prefers setPasswordLink when both keys are present", async () => {
    const res = await post(
      validBody([recipient({ temporaryPassword: "legacy-value-should-be-ignored" })]),
    );

    assert.equal(res.status, 200);
    const html = transporter.sent[0].html ?? "";
    assert.ok(html.includes(SET_PASSWORD_LINK), "expected the new key to win");
    assert.ok(
      !html.includes("legacy-value-should-be-ignored"),
      "the legacy value must not leak into the message when the new key is present",
    );
  });
});

describe("POST send-student-credentials-batch — validation", () => {
  test("rejects a recipient with neither credential key", async () => {
    const res = await post(validBody([recipient({ setPasswordLink: undefined })]));

    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string; details: string };
    assert.equal(body.error, "Missing required fields");
    assert.match(body.details, /setPasswordLink or temporaryPassword/);
    assert.equal(transporter.sent.length, 0, "nothing may be sent when validation fails");
  });

  test("rejects a non-URL value under the new key", async () => {
    const res = await post(validBody([recipient({ setPasswordLink: "Xk7!pQ2r" })]));

    assert.equal(res.status, 400);
    assert.equal((await res.json() as { error: string }).error, "Invalid set-password link");
    assert.equal(transporter.sent.length, 0);
  });

  test("rejects a malformed email address", async () => {
    for (const bad of ["not-an-email", "missing@tld", "@example.com", ""]) {
      const res = await post(validBody([recipient({ to: bad })]));
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(bad)}`);
      assert.equal((await res.json() as { error: string }).error, "Invalid email format");
    }
    assert.equal(transporter.sent.length, 0);
  });

  test("rejects a recipient with no firstName", async () => {
    const res = await post(validBody([recipient({ firstName: "" })]));

    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string; details: string };
    assert.equal(body.error, "Missing required fields");
    assert.match(body.details, /firstName/);
  });

  test("rejects more than 100 recipients", async () => {
    const recipients = Array.from({ length: 101 }, (_, i) =>
      recipient({ to: `student${i}@example.ac.rs` }),
    );

    const res = await post(validBody(recipients));

    assert.equal(res.status, 400);
    assert.equal((await res.json() as { error: string }).error, "Too many recipients");
    assert.equal(transporter.sent.length, 0);
  });

  test("accepts exactly 100 recipients", async () => {
    const recipients = Array.from({ length: 100 }, (_, i) =>
      recipient({ to: `student${i}@example.ac.rs` }),
    );

    const res = await post(validBody(recipients));

    assert.equal(res.status, 200);
    assert.equal(transporter.sent.length, 100);
  });

  test("rejects an empty or non-array recipients field", async () => {
    for (const recipients of [[], undefined, "nope"]) {
      const res = await post({ loginUrl: LOGIN_URL, recipients });
      assert.equal(res.status, 400);
      assert.match((await res.json() as { details: string }).details, /non-empty array/);
    }
  });

  test("rejects a missing or malformed loginUrl", async () => {
    for (const loginUrl of [undefined, "", "ftp://example.com", "just-text"]) {
      const res = await post({ loginUrl, recipients: [recipient()] });
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(loginUrl)}`);
      assert.equal((await res.json() as { error: string }).error, "Invalid login URL");
    }
  });

  test("rejects a malformed JSON body", async () => {
    const res = await router.request("/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{ not json",
    });

    assert.equal(res.status, 400);
    assert.equal((await res.json() as { error: string }).error, "Invalid JSON body");
  });

  test("validates the whole roster before sending any of it", async () => {
    // The bad recipient is last, so a route that validated lazily would already have sent the first
    // two before noticing.
    const res = await post(
      validBody([
        recipient({ to: "a@example.ac.rs" }),
        recipient({ to: "b@example.ac.rs" }),
        recipient({ to: "broken" }),
      ]),
    );

    assert.equal(res.status, 400);
    assert.equal(transporter.sent.length, 0, "no partial send may escape a rejected batch");
  });
});

describe("POST send-student-credentials-batch — partial failure", () => {
  test("one failed send does not abort the rest of the batch", async () => {
    const addresses = ["a@example.ac.rs", "b@example.ac.rs", "c@example.ac.rs", "d@example.ac.rs"];
    useTransporter(createFakeTransporter({ failFor: ["b@example.ac.rs"] }));

    const res = await post(validBody(addresses.map((to) => recipient({ to }))));

    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      success: boolean;
      sent: number;
      failed: { to: string; error: string }[];
    };

    assert.equal(body.success, true);
    assert.equal(body.sent, 3);
    assert.deepEqual(body.failed.map((f) => f.to), ["b@example.ac.rs"]);

    // Every address was attempted, and the three good ones actually went out.
    assert.deepEqual(transporter.attempted, addresses);
    assert.deepEqual(
      transporter.sent.map((m) => m.to),
      ["a@example.ac.rs", "c@example.ac.rs", "d@example.ac.rs"],
    );
  });

  test("reports a batch where every send failed without throwing", async () => {
    const addresses = ["a@example.ac.rs", "b@example.ac.rs"];
    useTransporter(createFakeTransporter({ failFor: addresses }));

    const res = await post(validBody(addresses.map((to) => recipient({ to }))));

    assert.equal(res.status, 200);
    const body = (await res.json()) as { sent: number; failed: unknown[] };
    assert.equal(body.sent, 0);
    assert.equal(body.failed.length, 2);
  });

  test("maps SMTP auth failures to a non-technical message", async () => {
    useTransporter(
      createFakeTransporter({
        failFor: ["a@example.ac.rs"],
        error: Object.assign(new Error("535 5.7.8 nope"), { code: "EAUTH" }),
      }),
    );

    const res = await post(validBody([recipient({ to: "a@example.ac.rs" })]));

    const body = (await res.json()) as { failed: { error: string }[] };
    assert.equal(body.failed[0].error, "SMTP authentication failed. Check your credentials.");
    assert.ok(
      !body.failed[0].error.includes("535"),
      "raw SMTP protocol detail must not reach the caller",
    );
  });
});

describe("POST send-student-credentials-batch — message composition", () => {
  test("sends one message per recipient, addressed individually", async () => {
    const addresses = ["a@example.ac.rs", "b@example.ac.rs", "c@example.ac.rs"];

    await post(validBody(addresses.map((to, i) => recipient({ to, firstName: `Student${i}` }))));

    assert.deepEqual(transporter.sent.map((m) => m.to), addresses);
    // No BCC-style fan-out: each student's link must go only to that student.
    transporter.sent.forEach((message, i) => {
      assert.ok(message.html?.includes(`Student${i}`));
    });
  });

  test("uses the supplied appName in the From header and subject", async () => {
    await post({ ...validBody([recipient()]), appName: "Tapiz LMS" });

    const [message] = transporter.sent;
    assert.equal(message.from, '"Tapiz LMS" <no-reply@test.invalid>');
    assert.match(message.subject ?? "", /^Tapiz LMS · /);
  });

  test("falls back to the default appName", async () => {
    await post(validBody([recipient()]));

    assert.equal(transporter.sent[0].from, '"Tapiz LMS" <no-reply@test.invalid>');
  });

  test("sends both an HTML and a plaintext part", async () => {
    await post(validBody([recipient()]));

    const [message] = transporter.sent;
    assert.ok(message.html && message.html.length > 0);
    assert.ok(message.text && message.text.length > 0);
    assert.ok(message.text.includes(SET_PASSWORD_LINK));
  });
});

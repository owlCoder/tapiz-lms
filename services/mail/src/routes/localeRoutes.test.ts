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
import { messagesFor } from "../core/i18n/index.js";

/**
 * Route-level locale contract.
 *
 * The template suite proves each template honours a locale it is handed; this one proves the wire
 * field actually reaches it — including the two properties the API change hangs on: a request with
 * no `locale` still sends Serbian, and a bad `locale` still sends rather than 400s.
 */

// Same rationale as the sibling route suites: pacing is exercised in sendThrottle.test.ts.
process.env.MAIL_SEND_DELAY_MS = "0";

let transporter: FakeTransporter;
let twoFa: Hono;
let credentials: Hono;
let studentDigest: Hono;

before(async () => {
  mock.module("../core/mailer.ts", mailerMock(delegatingTransporter(() => transporter)));

  ({ send2faRouter: twoFa } = await import("./send2faRoute.js"));
  ({ sendStudentCredentialsBatchRouter: credentials } = await import(
    "./sendStudentCredentialsBatchRoute.js"
  ));
  ({ sendStudentDigestBatchRouter: studentDigest } = await import("./sendStudentDigestBatchRoute.js"));
});

beforeEach(() => {
  transporter = createFakeTransporter();
});

const LOCALES = ["sr", "sr-Cyrl", "en", "hu", "fr"] as const;

describe("POST send-2fa — locale on the wire", () => {
  async function post(body: unknown): Promise<Response> {
    return twoFa.request("/", jsonPost(body));
  }

  const base = { to: "ana@example.ac.rs", code: "123456", appName: "Tapiz LMS" };

  test("each locale produces that locale's subject and body", async () => {
    for (const locale of LOCALES) {
      transporter = createFakeTransporter();

      const res = await post({ ...base, locale });
      assert.equal(res.status, 200, `${locale}: send must succeed`);

      const [message] = transporter.sent;
      const t = messagesFor(locale);
      assert.equal(message.subject, t.twoFactor.subject("Tapiz LMS", "123456"), `${locale}: subject`);
      assert.ok(message.html?.includes(t.twoFactor.badge), `${locale}: HTML body`);
      assert.ok(message.text?.includes(t.twoFactor.textIgnore), `${locale}: plaintext body`);
    }
  });

  test("omitting locale sends Serbian, exactly as before the field existed", async () => {
    const res = await post(base);
    assert.equal(res.status, 200);

    transporter = createFakeTransporter();
    await post({ ...base, locale: "sr" });

    // Same request with and without the field must produce the identical message.
    const explicit = transporter.sent[0];
    transporter = createFakeTransporter();
    await post(base);
    const implicit = transporter.sent[0];

    assert.equal(implicit.subject, explicit.subject);
    assert.equal(implicit.html, explicit.html);
    assert.equal(implicit.text, explicit.text);
  });

  test("an unsupported locale falls back to Serbian instead of failing the send", async () => {
    // A 400 here would mean a mistyped locale costs someone their sign-in code.
    for (const locale of ["de", "sr-Latn", "", null, 42, {}]) {
      transporter = createFakeTransporter();

      const res = await post({ ...base, locale });

      assert.equal(res.status, 200, `${JSON.stringify(locale)}: must still send`);
      assert.equal(transporter.sent.length, 1);
      assert.equal(
        transporter.sent[0].subject,
        messagesFor("sr").twoFactor.subject("Tapiz LMS", "123456"),
        `${JSON.stringify(locale)}: must fall back to sr`,
      );
    }
  });
});

describe("POST send-student-credentials-batch — per-recipient locale", () => {
  const LOGIN_URL = "https://tapizlms.stative.nl/login";
  const LINK = "https://tapizlms.stative.nl/auth/set-password?token=abc123";

  async function post(body: unknown): Promise<Response> {
    return credentials.request("/", jsonPost(body));
  }

  test("each recipient gets their own language in one batch", async () => {
    // The case this exists for: a roster import spans a cohort that does not share a language.
    const recipients = LOCALES.map((locale, i) => ({
      to: `student${i}@example.ac.rs`,
      firstName: `Student${i}`,
      setPasswordLink: LINK,
      locale,
    }));

    const res = await post({ loginUrl: LOGIN_URL, recipients, appName: "Tapiz LMS" });
    assert.equal(res.status, 200);
    assert.equal(transporter.sent.length, LOCALES.length);

    transporter.sent.forEach((message, i) => {
      const t = messagesFor(LOCALES[i]);
      assert.equal(message.subject, t.studentCredentials.subject("Tapiz LMS"), `${LOCALES[i]}: subject`);
      assert.ok(message.html?.includes(t.studentCredentials.usernameLabel), `${LOCALES[i]}: body`);
      // Every student still gets their own link and name, whatever the language.
      assert.ok(message.html?.includes(LINK));
      assert.ok(message.html?.includes(`Student${i}`));
    });
  });

  test("a recipient without a locale inherits the batch locale", async () => {
    const res = await post({
      loginUrl: LOGIN_URL,
      appName: "Tapiz LMS",
      locale: "fr",
      recipients: [
        { to: "a@example.ac.rs", firstName: "Alice", setPasswordLink: LINK },
        { to: "b@example.ac.rs", firstName: "Bob", setPasswordLink: LINK, locale: "hu" },
      ],
    });

    assert.equal(res.status, 200);
    const [first, second] = transporter.sent;
    assert.equal(first.subject, messagesFor("fr").studentCredentials.subject("Tapiz LMS"));
    assert.equal(
      second.subject,
      messagesFor("hu").studentCredentials.subject("Tapiz LMS"),
      "a recipient's own locale must win over the batch default",
    );
  });

  test("with no locale anywhere the batch is Serbian, as before", async () => {
    const res = await post({
      loginUrl: LOGIN_URL,
      appName: "Tapiz LMS",
      recipients: [{ to: "a@example.ac.rs", firstName: "Ana", setPasswordLink: LINK }],
    });

    assert.equal(res.status, 200);
    assert.equal(
      transporter.sent[0].subject,
      messagesFor("sr").studentCredentials.subject("Tapiz LMS"),
    );
  });

  test("an invalid per-recipient locale falls back without failing the batch", async () => {
    const res = await post({
      loginUrl: LOGIN_URL,
      appName: "Tapiz LMS",
      recipients: [
        { to: "a@example.ac.rs", firstName: "Ana", setPasswordLink: LINK, locale: "klingon" },
        { to: "b@example.ac.rs", firstName: "Bob", setPasswordLink: LINK, locale: "en" },
      ],
    });

    assert.equal(res.status, 200);
    assert.equal(transporter.sent.length, 2, "one bad locale must not cost the batch");
    assert.equal(transporter.sent[0].subject, messagesFor("sr").studentCredentials.subject("Tapiz LMS"));
    assert.equal(transporter.sent[1].subject, messagesFor("en").studentCredentials.subject("Tapiz LMS"));
  });
});

describe("POST send-student-digest-batch — locale", () => {
  function recipient(to: string, locale?: string) {
    return {
      to,
      firstName: "Ana",
      deadlines: [{ subjectName: "Analiza 1", title: "Kolokvijum", closesAt: "2026-08-01T21:59:00.000Z" }],
      grades: [],
      ...(locale ? { locale } : {}),
    };
  }

  test("subject line follows each recipient's locale and cadence", async () => {
    for (const cadence of ["daily", "weekly"] as const) {
      transporter = createFakeTransporter();

      const res = await studentDigest.request(
        "/",
        jsonPost({
          cadence,
          appName: "Tapiz LMS",
          recipients: LOCALES.map((locale, i) => recipient(`s${i}@example.ac.rs`, locale)),
        }),
      );

      assert.equal(res.status, 200);
      transporter.sent.forEach((message, i) => {
        const t = messagesFor(LOCALES[i]);
        const expected =
          cadence === "daily" ? t.studentDigest.subjectDaily("Tapiz LMS") : t.studentDigest.subjectWeekly("Tapiz LMS");
        assert.equal(message.subject, expected, `${LOCALES[i]} ${cadence}`);
      });
    }
  });

  test("locale does not change validation: an empty digest is still rejected", async () => {
    // The locale field must not become an escape hatch around the empty-digest rule.
    const res = await studentDigest.request(
      "/",
      jsonPost({
        cadence: "daily",
        recipients: [{ to: "a@example.ac.rs", firstName: "Ana", deadlines: [], grades: [], locale: "en" }],
      }),
    );

    assert.equal(res.status, 400);
    assert.equal((await res.json() as { error: string }).error, "Empty digest");
    assert.equal(transporter.sent.length, 0);
  });
});

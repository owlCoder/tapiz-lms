import { test } from "node:test";
import assert from "node:assert/strict";
import { LoginAnomalyService } from "../src/Application/services/auth/login/LoginAnomalyService";
import type { NewSignInMailClient, NewSignInMailPayload } from "../src/Application/services/auth/login/NewSignInMailClient";
import type {
  ILoginEventRepository, KnownLoginFingerprint, NewLoginEvent,
} from "../src/Domain/repositories/auth/ILoginEventRepository";
import type { LoginEvent } from "../src/Domain/models/LoginEvent";
import type { ILogger } from "../src/Domain/ports/ILogger";

const silentLogger: ILogger = {
  info: () => {}, warn: () => {}, error: () => {}, debug: () => {},
} as unknown as ILogger;

interface Harness {
  service: LoginAnomalyService;
  created: NewLoginEvent[];
  sent: NewSignInMailPayload[];
  notified: number[];
}

function harness(opts: {
  known?: KnownLoginFingerprint[];
  mailEnabled?: boolean;
  mailThrows?: boolean;
  createThrows?: boolean;
} = {}): Harness {
  const created: NewLoginEvent[] = [];
  const sent: NewSignInMailPayload[] = [];
  const notified: number[] = [];

  const repo: ILoginEventRepository = {
    findRecentFingerprints: async () => opts.known ?? [],
    create: async (e) => {
      if (opts.createThrows) throw new Error("db down");
      created.push(e);
      return { ...e, id: 42, notifiedAt: null, createdAt: new Date("2026-07-29T12:00:00Z") } as LoginEvent;
    },
    markNotified: async (id) => { notified.push(id); },
    findRecentForUser: async () => [],
    deleteOlderThan: async () => 0,
    deleteForUser: async () => 0,
  };

  const mail = {
    isEnabled: () => opts.mailEnabled ?? true,
    sendNewSignIn: async (p: NewSignInMailPayload) => {
      if (opts.mailThrows) throw new Error("mail down");
      sent.push(p);
    },
  } as unknown as NewSignInMailClient;

  return { service: new LoginAnomalyService(repo, mail, silentLogger), created, sent, notified };
}

const input = (over: Partial<{ ipPrefix: string | null; device: string | null }> = {}) => ({
  userId: 7,
  role: "student" as const,
  email: "mila@student.ac.rs",
  context: {
    ipPrefix: "192.168.1.0" as string | null,
    device: "Chrome na Windows" as string | null,
    method: "password" as const,
    ...over,
  },
});

// ── familiarity ────────────────────────────────────────────────────────────

test("a sign-in matching a known network and device is not flagged", async () => {
  const h = harness({ known: [{ ipPrefix: "192.168.1.0", device: "Chrome na Windows" }] });
  await h.service.recordLogin(input());
  assert.equal(h.created[0].isNewDevice, false);
  assert.equal(h.sent.length, 0);
});

test("a known device on a new network is not flagged", async () => {
  // Same laptop moving from campus to home must stay quiet.
  const h = harness({ known: [{ ipPrefix: "10.0.0.0", device: "Chrome na Windows" }] });
  await h.service.recordLogin(input({ ipPrefix: "192.168.1.0" }));
  assert.equal(h.created[0].isNewDevice, false);
  assert.equal(h.sent.length, 0);
});

test("a new device on a known network is not flagged", async () => {
  // A phone joining the home WiFi the laptop already uses.
  const h = harness({ known: [{ ipPrefix: "192.168.1.0", device: "Chrome na Windows" }] });
  await h.service.recordLogin(input({ device: "Safari na iOS" }));
  assert.equal(h.created[0].isNewDevice, false);
  assert.equal(h.sent.length, 0);
});

test("a new device on a new network is flagged and notified", async () => {
  const h = harness({ known: [{ ipPrefix: "10.0.0.0", device: "Chrome na Windows" }] });
  await h.service.recordLogin(input({ ipPrefix: "203.0.113.0", device: "Firefox na Linux" }));
  assert.equal(h.created[0].isNewDevice, true);
  assert.equal(h.sent.length, 1);
  assert.equal(h.sent[0].to, "mila@student.ac.rs");
});

// ── silence in ambiguous cases ─────────────────────────────────────────────

test("the first sign-in on an account with no history is never flagged", async () => {
  // Otherwise every new user is greeted with a security warning about their own first login.
  const h = harness({ known: [] });
  await h.service.recordLogin(input());
  assert.equal(h.created[0].isNewDevice, false);
  assert.equal(h.sent.length, 0);
});

test("unknown network and device do not match a stored unknown", async () => {
  // Two nulls are not evidence of familiarity; behind a header-stripping proxy everyone would
  // otherwise look like the same person.
  const h = harness({ known: [{ ipPrefix: null, device: null }] });
  await h.service.recordLogin(input({ ipPrefix: null, device: null }));
  assert.equal(h.created[0].isNewDevice, true);
});

// ── the sign-in must survive every failure below it ────────────────────────

test("a failed insert never throws at the caller", async () => {
  const h = harness({ createThrows: true });
  await h.service.recordLogin(input());
  assert.equal(h.sent.length, 0);
});

test("a failed email never throws, and leaves the row un-notified", async () => {
  const h = harness({ known: [{ ipPrefix: "10.0.0.0", device: "Chrome na Windows" }], mailThrows: true });
  await h.service.recordLogin(input({ ipPrefix: "203.0.113.0", device: "Firefox na Linux" }));
  assert.equal(h.created[0].isNewDevice, true);
  // Still recorded as new, but not marked notified — the failure stays visible in the data.
  assert.deepEqual(h.notified, []);
});

test("a disabled mail service still records the sign-in", async () => {
  const h = harness({ known: [{ ipPrefix: "10.0.0.0", device: "Chrome na Windows" }], mailEnabled: false });
  await h.service.recordLogin(input({ ipPrefix: "203.0.113.0", device: "Firefox na Linux" }));
  assert.equal(h.created.length, 1);
  assert.equal(h.created[0].isNewDevice, true);
  assert.equal(h.sent.length, 0);
});

test("a successful email marks the row notified exactly once", async () => {
  const h = harness({ known: [{ ipPrefix: "10.0.0.0", device: "Chrome na Windows" }] });
  await h.service.recordLogin(input({ ipPrefix: "203.0.113.0", device: "Firefox na Linux" }));
  assert.deepEqual(h.notified, [42]);
});

// ── what the email carries ─────────────────────────────────────────────────

test("the alert reports the role and method in readable form, not raw identifiers", async () => {
  const h = harness({ known: [{ ipPrefix: "10.0.0.0", device: "Chrome na Windows" }] });
  await h.service.recordLogin({
    ...input({ ipPrefix: "203.0.113.0", device: "Safari na iOS" }),
    role: "faculty_manager",
    context: { ipPrefix: "203.0.113.0", device: "Safari na iOS", method: "passkey" },
  });
  assert.equal(h.sent[0].roleLabel, "Zaduženo lice fakulteta");
  assert.equal(h.sent[0].method, "Pristupni ključ");
});

test("the alert carries only the truncated prefix as location", async () => {
  const h = harness({ known: [{ ipPrefix: "10.0.0.0", device: "Chrome na Windows" }] });
  await h.service.recordLogin(input({ ipPrefix: "203.0.113.0", device: "Firefox na Linux" }));
  assert.equal(h.sent[0].location, "203.0.113.0");
});

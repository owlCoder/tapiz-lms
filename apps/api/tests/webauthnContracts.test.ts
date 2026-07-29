import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IWebauthnService } from "../src/Domain/services/auth/webauthn/IWebauthnService";

process.env.JWT_SECRET = "test-secret";
process.env.WEBAUTHN_RP_ID = "localhost";
process.env.WEBAUTHN_ORIGINS = "http://localhost:5173";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

const studentToken = signToken({
  sub: 7, role: "student", email: "mila@student.ac.rs",
  firstName: "Mila", lastName: "Jovic", plan: "free",
});

async function buildApp(service: Partial<IWebauthnService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createWebauthnRouter } = await import("../src/Presentation/routes/auth/webauthnRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/auth", createWebauthnRouter(service as IWebauthnService));
  return app;
}

const okResult = <T>(value: T) => ({ ok: true as const, value });
const errResult = (code: string, statusCode: number) => ({
  ok: false as const, error: { code, message: code }, statusCode,
});

const sampleCredential = {
  id: 1,
  label: "YubiKey",
  deviceType: "cross-platform",
  backedUp: false,
  createdAt: new Date("2026-07-29T10:00:00Z"),
  lastUsedAt: null,
};

// ── webauthnListCredentials ────────────────────────────────────────────────

test("webauthnListCredentials: returns the caller's passkeys", async () => {
  const app = await buildApp({
    listCredentials: async () => okResult([sampleCredential]),
  });
  const res = await app.request("/auth/webauthn/credentials", {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.length, 1);
  assert.equal(body[0].label, "YubiKey");
});

test("webauthnListCredentials: never exposes verification material", async () => {
  const app = await buildApp({ listCredentials: async () => okResult([sampleCredential]) });
  const res = await app.request("/auth/webauthn/credentials", {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const body = await res.json();
  // The public key and credential ID are useless to the UI and are deliberately not sent.
  assert.equal(body[0].publicKey, undefined);
  assert.equal(body[0].credentialId, undefined);
});

test("webauthnListCredentials: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listCredentials: async () => okResult([]) });
  const res = await app.request("/auth/webauthn/credentials");
  assert.equal(res.status, 401);
});

test("webauthnListCredentials: is scoped to the token's own user, not a query param", async () => {
  let seenUserId: number | undefined;
  let seenRole: string | undefined;
  const app = await buildApp({
    listCredentials: async (userId, role) => { seenUserId = userId; seenRole = role; return okResult([]); },
  });
  // A forged userId in the query string must be ignored in favour of the JWT claim.
  await app.request("/auth/webauthn/credentials?userId=999", {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(seenUserId, 7);
  assert.equal(seenRole, "student");
});

// ── webauthnRegisterBegin ──────────────────────────────────────────────────

test("webauthnRegisterBegin: returns options carrying a challenge", async () => {
  const app = await buildApp({
    beginRegistration: async () => okResult({ challenge: "abc", rp: { id: "localhost" } }),
  });
  const res = await app.request("/auth/webauthn/register/begin", {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).challenge, "abc");
});

test("webauthnRegisterBegin: identity comes from the token, not the request body", async () => {
  let seen: { id: number; role: string; email: string } | undefined;
  const app = await buildApp({
    beginRegistration: async (identity) => { seen = identity; return okResult({ challenge: "abc" }); },
  });
  await app.request("/auth/webauthn/register/begin", {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ id: 999, role: "super_admin", email: "attacker@evil.test" }),
  });
  assert.equal(seen?.id, 7);
  assert.equal(seen?.role, "student");
  assert.equal(seen?.email, "mila@student.ac.rs");
});

test("webauthnRegisterBegin: at the credential cap returns 409", async () => {
  const app = await buildApp({
    beginRegistration: async () => errResult("WEBAUTHN_TOO_MANY_CREDENTIALS", 409),
  });
  const res = await app.request("/auth/webauthn/register/begin", {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 409);
});

test("webauthnRegisterBegin: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ beginRegistration: async () => okResult({ challenge: "abc" }) });
  const res = await app.request("/auth/webauthn/register/begin", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}),
  });
  assert.equal(res.status, 401);
});

// ── webauthnRegisterFinish ─────────────────────────────────────────────────

const validAttestation = {
  id: "cred-1", rawId: "cred-1", type: "public-key" as const,
  response: { clientDataJSON: "x", attestationObject: "y" },
};

test("webauthnRegisterFinish: a verified credential is returned as 201", async () => {
  const app = await buildApp({ finishRegistration: async () => okResult(sampleCredential) });
  const res = await app.request("/auth/webauthn/register/finish", {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ label: "YubiKey", credential: validAttestation }),
  });
  assert.equal(res.status, 201);
  assert.equal((await res.json()).label, "YubiKey");
});

test("webauthnRegisterFinish: an empty label is rejected with 400", async () => {
  const app = await buildApp({ finishRegistration: async () => okResult(sampleCredential) });
  const res = await app.request("/auth/webauthn/register/finish", {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ label: "   ", credential: validAttestation }),
  });
  assert.equal(res.status, 400);
});

test("webauthnRegisterFinish: an expired challenge surfaces as 401", async () => {
  const app = await buildApp({
    finishRegistration: async () => errResult("WEBAUTHN_CHALLENGE_EXPIRED", 401),
  });
  const res = await app.request("/auth/webauthn/register/finish", {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ label: "YubiKey", credential: validAttestation }),
  });
  assert.equal(res.status, 401);
});

test("webauthnRegisterFinish: a duplicate credential surfaces as 409", async () => {
  const app = await buildApp({
    finishRegistration: async () => errResult("WEBAUTHN_CREDENTIAL_EXISTS", 409),
  });
  const res = await app.request("/auth/webauthn/register/finish", {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ label: "YubiKey", credential: validAttestation }),
  });
  assert.equal(res.status, 409);
});

// ── webauthnLoginBegin ─────────────────────────────────────────────────────

test("webauthnLoginBegin: is reachable without authentication", async () => {
  const app = await buildApp({
    beginAuthentication: async () => okResult({ challenge: "abc", handle: "h1" }),
  });
  const res = await app.request("/auth/webauthn/login/begin", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}),
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).handle, "h1");
});

test("webauthnLoginBegin: offers no credential list, so account existence is not leaked", async () => {
  const app = await buildApp({
    beginAuthentication: async () => okResult({ challenge: "abc", handle: "h1", allowCredentials: [] }),
  });
  const res = await app.request("/auth/webauthn/login/begin", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}),
  });
  const body = await res.json();
  assert.deepEqual(body.allowCredentials, []);
});

// ── webauthnLoginFinish ────────────────────────────────────────────────────

const validAssertion = {
  handle: "h1",
  assertion: {
    id: "cred-1", rawId: "cred-1", type: "public-key" as const,
    response: { clientDataJSON: "x", authenticatorData: "y", signature: "z" },
  },
};

test("webauthnLoginFinish: a verified assertion returns a session token", async () => {
  const app = await buildApp({
    finishAuthentication: async () => okResult({
      token: "jwt-token", role: "student", firstName: "Mila", lastName: "Jovic",
      email: "mila@student.ac.rs", facultyLogoUrl: null,
    }),
  });
  const res = await app.request("/auth/webauthn/login/finish", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validAssertion),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.token, "jwt-token");
  assert.equal(body.role, "student");
});

test("webauthnLoginFinish: a missing handle is rejected with 400", async () => {
  const app = await buildApp({ finishAuthentication: async () => okResult({ token: "t", role: "student" }) });
  const res = await app.request("/auth/webauthn/login/finish", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ assertion: validAssertion.assertion }),
  });
  assert.equal(res.status, 400);
});

test("webauthnLoginFinish: an unknown credential and a bad signature are indistinguishable", async () => {
  // Both must present as the same 401, or the endpoint becomes a credential-existence oracle.
  const unknown = await buildApp({
    finishAuthentication: async () => errResult("WEBAUTHN_UNKNOWN_CREDENTIAL", 401),
  });
  const bad = await buildApp({
    finishAuthentication: async () => errResult("WEBAUTHN_VERIFICATION_FAILED", 401),
  });
  const req = () => ({
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validAssertion),
  });
  const resUnknown = await unknown.request("/auth/webauthn/login/finish", req());
  const resBad = await bad.request("/auth/webauthn/login/finish", req());
  assert.equal(resUnknown.status, resBad.status);
  assert.equal(resUnknown.status, 401);
});

// ── webauthnDeleteCredential ───────────────────────────────────────────────

test("webauthnDeleteCredential: removing an owned passkey returns 200", async () => {
  const app = await buildApp({ deleteCredential: async () => okResult(undefined) });
  const res = await app.request("/auth/webauthn/credentials/1", {
    method: "DELETE", headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).code, "PASSKEY_REMOVED");
});

test("webauthnDeleteCredential: is scoped to the caller, so another user's id cannot be revoked", async () => {
  let seen: { id: number; userId: number; role: string } | undefined;
  const app = await buildApp({
    deleteCredential: async (id, userId, role) => { seen = { id, userId, role }; return okResult(undefined); },
  });
  await app.request("/auth/webauthn/credentials/55", {
    method: "DELETE", headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(seen?.id, 55);
  assert.equal(seen?.userId, 7);
  assert.equal(seen?.role, "student");
});

test("webauthnDeleteCredential: a credential owned by someone else surfaces as 404", async () => {
  const app = await buildApp({
    deleteCredential: async () => errResult("WEBAUTHN_CREDENTIAL_NOT_FOUND", 404),
  });
  const res = await app.request("/auth/webauthn/credentials/999", {
    method: "DELETE", headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(res.status, 404);
});

test("webauthnDeleteCredential: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ deleteCredential: async () => okResult(undefined) });
  const res = await app.request("/auth/webauthn/credentials/1", { method: "DELETE" });
  assert.equal(res.status, 401);
});

test("webauthnDeleteCredential: a non-numeric id is rejected with 400", async () => {
  const app = await buildApp({ deleteCredential: async () => okResult(undefined) });
  const res = await app.request("/auth/webauthn/credentials/abc", {
    method: "DELETE", headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(res.status, 400);
});

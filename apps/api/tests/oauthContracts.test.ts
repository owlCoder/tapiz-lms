import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type Redis from "ioredis";
import type { IOAuthProfileRepository, OAuthProfileRow } from "../src/Domain/repositories/oauth/IOAuthProfileRepository";

process.env.JWT_SECRET = "test-secret";
process.env.OAUTH_CLIENTS = JSON.stringify([
  {
    client_id: "boards",
    client_secret_sha256: createHash("sha256").update("boards-secret").digest("hex"),
    redirect_uris: ["https://boards.example.com/callback"],
  },
]);

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

// Minimal in-memory fake of the ioredis subset used by `OAuthService`
// (authorization-code store) and `entitlementResolver`/`planCache` (plan cache lookups,
// which gracefully fall back to the hardcoded catalog on a cache miss/error).
function makeFakeRedis(): Redis {
  const store = new Map<string, string>();
  const fake = {
    set: async (key: string, value: string, _mode?: string, _ttl?: number) => {
      store.set(key, value);
      return "OK";
    },
    call: async (cmd: string, key: string) => {
      if (cmd !== "GETDEL") throw new Error(`unsupported fake call: ${cmd}`);
      const value = store.get(key) ?? null;
      store.delete(key);
      return value;
    },
    get: async (key: string) => store.get(key) ?? null,
    setex: async (key: string, _ttl: number, value: string) => {
      store.set(key, value);
      return "OK" as const;
    },
    del: async (key: string) => {
      store.delete(key) ? 1 : 0;
    },
  };
  return fake as unknown as Redis;
}

function makeClosedRedis(): Redis {
  return {
    status: "ready",
    set: async () => { throw new Error("Connection is closed."); },
    call: async () => { throw new Error("Connection is closed."); },
  } as unknown as Redis;
}

const silentLogger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

async function buildApp(profileRepo: Partial<IOAuthProfileRepository>) {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { setAppLogger } = await import("../src/Infrastructure/logging/appLogger");
  setAppLogger(silentLogger);
  setValkeyClient(makeFakeRedis());

  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createOAuthRouter } = await import("../src/Presentation/routes/oauth/oauthRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/oauth", createOAuthRouter(profileRepo as IOAuthProfileRepository));
  return app;
}

afterEach(async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(null);
});

beforeEach(() => {});

const CODE_VERIFIER = "a".repeat(64);
const CODE_CHALLENGE = createHash("sha256").update(CODE_VERIFIER).digest("base64url");

const activeStudentRow: OAuthProfileRow = {
  email: "student@example.com",
  firstName: "Pera",
  lastName: "Peric",
  isActive: true,
  facultyId: 3,
  smer: "RN",
  indexNumber: 123,
  enrollmentYear: 2023,
};

// ── /oauth/authorize ──────────────────────────────────────────────────────────

test("oauthAuthorize: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({});

  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "boards",
      redirect_uri: "https://boards.example.com/callback",
      code_challenge: CODE_CHALLENGE,
      code_challenge_method: "S256",
    }),
  });

  assert.equal(res.status, 401);
});

test("oauthAuthorize: an invalid body (bad code_challenge) is rejected with 400 before reaching the handler", async () => {
  const app = await buildApp({});
  const token = signToken({ sub: 1, role: "student" });

  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "boards",
      redirect_uri: "https://boards.example.com/callback",
      code_challenge: "too-short",
      code_challenge_method: "S256",
    }),
  });

  assert.equal(res.status, 400);
});

test("oauthAuthorize: unknown client_id returns RFC 6749 invalid_client 400", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const token = signToken({ sub: 1, role: "student" });

  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "unknown-client",
      redirect_uri: "https://boards.example.com/callback",
      code_challenge: CODE_CHALLENGE,
      code_challenge_method: "S256",
    }),
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: string; error_description: string };
  assert.equal(body.error, "invalid_client");
});

test("oauthAuthorize: a redirect_uri not on the allowlist returns invalid_request 400", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const token = signToken({ sub: 1, role: "student" });

  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "boards",
      redirect_uri: "https://evil.example.com/callback",
      code_challenge: CODE_CHALLENGE,
      code_challenge_method: "S256",
    }),
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "invalid_request");
});

test("oauthAuthorize: a deactivated account returns access_denied 400", async () => {
  const app = await buildApp({ getProfile: async () => ({ ...activeStudentRow, isActive: false }) });
  const token = signToken({ sub: 1, role: "student" });

  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "boards",
      redirect_uri: "https://boards.example.com/callback",
      code_challenge: CODE_CHALLENGE,
      code_challenge_method: "S256",
    }),
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "access_denied");
});

test("oauthAuthorize: a valid request from an active user returns 200 with a code and echoed state", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const token = signToken({ sub: 1, role: "student" });

  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "boards",
      redirect_uri: "https://boards.example.com/callback",
      state: "xyz",
      code_challenge: CODE_CHALLENGE,
      code_challenge_method: "S256",
    }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { code: string; state: string | null };
  assert.ok(body.code.length > 0);
  assert.equal(body.state, "xyz");
});

test("oauthAuthorize: omitted state echoes back as null", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const token = signToken({ sub: 1, role: "student" });

  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "boards",
      redirect_uri: "https://boards.example.com/callback",
      code_challenge: CODE_CHALLENGE,
      code_challenge_method: "S256",
    }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { state: string | null };
  assert.equal(body.state, null);
});

test("oauthAuthorize: Redis outage returns OAuth temporarily_unavailable instead of an unhandled 500", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(makeClosedRedis());
  const token = signToken({ sub: 1, role: "student" });

  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "boards",
      redirect_uri: "https://boards.example.com/callback",
      code_challenge: CODE_CHALLENGE,
      code_challenge_method: "S256",
    }),
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "temporarily_unavailable");
});

// ── /oauth/token ───────────────────────────────────────────────────────────

async function getAuthorizationCode(app: Hono, profileRepo: Partial<IOAuthProfileRepository>): Promise<string> {
  void profileRepo;
  const token = signToken({ sub: 1, role: "student" });
  const res = await app.request("/oauth/authorize", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: "boards",
      redirect_uri: "https://boards.example.com/callback",
      code_challenge: CODE_CHALLENGE,
      code_challenge_method: "S256",
    }),
  });
  const body = (await res.json()) as { code: string };
  return body.code;
}

test("oauthToken: JSON body with HTTP Basic client auth issues a 200 access token, no-store headers", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const code = await getAuthorizationCode(app, {});
  const basic = Buffer.from("boards:boards-secret").toString("base64");

  const res = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Basic ${basic}` },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code,
      code_verifier: CODE_VERIFIER,
      client_id: "boards",
      redirect_uri: "https://boards.example.com/callback",
    }),
  });

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("pragma"), "no-cache");
  const body = (await res.json()) as { access_token: string; token_type: string; expires_in: number; scope: string };
  assert.equal(body.token_type, "Bearer");
  assert.equal(body.scope, "profile");
  assert.ok(body.access_token.length > 0);
});

test("oauthToken: form-urlencoded body with body client_secret (no Basic header) issues 200", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const code = await getAuthorizationCode(app, {});

  const form = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    code_verifier: CODE_VERIFIER,
    client_id: "boards",
    client_secret: "boards-secret",
    redirect_uri: "https://boards.example.com/callback",
  });

  const res = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { access_token: string };
  assert.ok(body.access_token.length > 0);
});

test("oauthToken: wrong client_secret is rejected with 401 invalid_client and WWW-Authenticate: Basic", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const code = await getAuthorizationCode(app, {});

  const res = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code,
      code_verifier: CODE_VERIFIER,
      client_id: "boards",
      client_secret: "wrong-secret",
      redirect_uri: "https://boards.example.com/callback",
    }),
  });

  assert.equal(res.status, 401);
  assert.equal(res.headers.get("www-authenticate"), "Basic");
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "invalid_client");
});

test("oauthToken: a replayed (already-consumed) code is rejected with 400 invalid_grant", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const code = await getAuthorizationCode(app, {});

  const requestBody = JSON.stringify({
    grant_type: "authorization_code",
    code,
    code_verifier: CODE_VERIFIER,
    client_id: "boards",
    client_secret: "boards-secret",
    redirect_uri: "https://boards.example.com/callback",
  });

  const first = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: requestBody,
  });
  assert.equal(first.status, 200);

  const replay = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: requestBody,
  });

  assert.equal(replay.status, 400);
  const body = (await replay.json()) as { error: string };
  assert.equal(body.error, "invalid_grant");
});

test("oauthToken: a wrong code_verifier (PKCE mismatch) is rejected with 400 invalid_grant", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const code = await getAuthorizationCode(app, {});

  const res = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code,
      code_verifier: "b".repeat(64),
      client_id: "boards",
      client_secret: "boards-secret",
      redirect_uri: "https://boards.example.com/callback",
    }),
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "invalid_grant");
});

test("oauthToken: a malformed body is rejected with 400 invalid_request before reaching the service", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });

  const res = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ grant_type: "authorization_code" }),
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "invalid_request");
});

test("oauthToken: Redis outage while consuming code returns OAuth temporarily_unavailable", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(makeClosedRedis());

  const res = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      // Schema-valid (AUTH_CODE_RE requires 20-128 chars) but never-issued code,
      // so the handler reaches the Redis consume step and hits the outage path.
      code: "stale-code-stale-code-stale-code",
      code_verifier: CODE_VERIFIER,
      client_id: "boards",
      client_secret: "boards-secret",
      redirect_uri: "https://boards.example.com/callback",
    }),
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "temporarily_unavailable");
});

// ── /oauth/userinfo ────────────────────────────────────────────────────────

async function issueAccessTokenViaFlow(app: Hono): Promise<string> {
  const code = await getAuthorizationCode(app, {});
  const res = await app.request("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code,
      code_verifier: CODE_VERIFIER,
      client_id: "boards",
      client_secret: "boards-secret",
      redirect_uri: "https://boards.example.com/callback",
    }),
  });
  const body = (await res.json()) as { access_token: string };
  return body.access_token;
}

test("oauthUserinfo: without a bearer token is rejected with 401 and WWW-Authenticate: Bearer", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });

  const res = await app.request("/oauth/userinfo");

  assert.equal(res.status, 401);
  assert.equal(res.headers.get("www-authenticate"), "Bearer");
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "invalid_token");
});

test("oauthUserinfo: a malformed bearer token is rejected with 401", async () => {
  const app = await buildApp({ getProfile: async () => activeStudentRow });

  const res = await app.request("/oauth/userinfo", {
    headers: { authorization: "Bearer not-a-real-token" },
  });

  assert.equal(res.status, 401);
});

test("oauthUserinfo: a valid access token returns 200 with the user's profile claims", async () => {
  const app = await buildApp({
    getProfile: async () => activeStudentRow,
    getFacultyBinding: async () => ({ shortName: "FTN", plan: "starter", licenseActive: false, licenseExpiresAt: null, licenseUpdatedAt: null }),
  });
  const accessToken = await issueAccessTokenViaFlow(app);

  const res = await app.request("/oauth/userinfo", {
    headers: { authorization: `Bearer ${accessToken}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    sub: string;
    email: string;
    role: string;
    plan: string;
    entitlements: string[];
    index_program?: string;
  };
  assert.equal(body.sub, "student:1");
  assert.equal(body.email, "student@example.com");
  assert.equal(body.role, "student");
  assert.equal(body.index_program, "RN");
  assert.equal(body.plan, "starter");
  assert.ok(Array.isArray(body.entitlements));
});

test("oauthUserinfo: a valid access token for a now-deactivated account is rejected with 401", async () => {
  let active = true;
  const app = await buildApp({ getProfile: async () => ({ ...activeStudentRow, isActive: active }) });
  const accessToken = await issueAccessTokenViaFlow(app);
  active = false;

  const res = await app.request("/oauth/userinfo", {
    headers: { authorization: `Bearer ${accessToken}` },
  });

  assert.equal(res.status, 401);
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "invalid_token");
});

// ── Manifest sanity ────────────────────────────────────────────────────────

test("oauthContractManifest: all 3 routes are typescript-only clientTargets (no Android consumer)", async () => {
  const { oauthContractManifest } = await import("../src/Presentation/contracts/oauth/oauthContracts");

  assert.equal(oauthContractManifest.routes.length, 3);
  for (const route of oauthContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});

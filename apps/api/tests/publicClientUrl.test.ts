import { test } from "node:test";
import assert from "node:assert/strict";

// shared/config resolves other environment variables at import time.
process.env.JWT_SECRET = "test-secret";

test("email link origin is one canonical frontend URL, not the CORS allowlist", async () => {
  const { resolvePublicClientUrl } = await import("../src/shared/config");

  assert.equal(
    resolvePublicClientUrl("https://tapizlms.stative.nl,https://tapizlms.vercel.app,https://tapiz-prod.vercel.app"),
    "https://tapizlms.stative.nl",
  );
  assert.equal(
    resolvePublicClientUrl("  , https://tapizlms.stative.nl/// , https://preview.example.com"),
    "https://tapizlms.stative.nl",
  );
  assert.equal(resolvePublicClientUrl("https://tapizlms.stative.nl/"), "https://tapizlms.stative.nl");
  assert.equal(resolvePublicClientUrl(""), "");
});

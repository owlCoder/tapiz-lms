#!/usr/bin/env node
// Preflight check for env vars that gate boot.
//
// Each of these is read at module scope in `src/shared/config.ts`, so a missing one
// throws while the module is still being evaluated — before Hono's error handler is
// registered and before telemetry init runs. The result is the whole API answering
// 500 on every route. `bootstrapTelemetry.ts` now reports that when it happens; this
// script exists so it doesn't have to, by catching it before a deploy goes out.
//
//   node scripts/checkRequiredEnv.mjs                 # check the current environment
//   vercel env pull .env.check && node scripts/... --file .env.check
//
// Exits 1 with the list of missing names, 0 when the environment can boot.

import { readFileSync } from "node:fs";

/**
 * `production` mirrors `NODE_ENV === "production"` branches in config.ts: outside
 * production these fall back to a dev default instead of throwing.
 */
const REQUIRED = [
  { name: "JWT_SECRET", production: false, why: "signs access tokens (config.ts:13)" },
  { name: "JWT_REFRESH_SECRET", production: true, why: "signs refresh tokens (config.ts:19)" },
  { name: "WEBAUTHN_RP_ID", production: true, why: "binds passkeys to a domain (config.ts:80)" },
  { name: "CLIENT_URL", production: true, why: "CORS allowlist + WebAuthn origins (config.ts:97)" },
];

/** WEBAUTHN_ORIGINS satisfies the same check as CLIENT_URL — either one is enough. */
const ALTERNATIVES = { CLIENT_URL: ["WEBAUTHN_ORIGINS"] };

function parseEnvFile(path) {
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = /^\s*(?:export\s+)?([\w.-]+)\s*=\s*(.*)$/.exec(line);
    if (!match || line.trimStart().startsWith("#")) continue;
    out[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const fileFlag = process.argv.indexOf("--file");
const env = fileFlag !== -1
  ? { ...process.env, ...parseEnvFile(process.argv[fileFlag + 1]) }
  : process.env;

const isProduction = (env.NODE_ENV ?? "production") === "production";
const has = (name) => typeof env[name] === "string" && env[name].trim() !== "";

const missing = REQUIRED
  .filter((v) => !v.production || isProduction)
  .filter((v) => !has(v.name) && !(ALTERNATIVES[v.name] ?? []).some(has));

if (missing.length > 0) {
  const scope = isProduction ? "production" : "development";
  console.error(`Missing ${missing.length} required env variable(s) for ${scope}:\n`);
  for (const v of missing) {
    const alt = ALTERNATIVES[v.name];
    const label = alt ? `${v.name} (or ${alt.join(", ")})` : v.name;
    console.error(`  ${label}\n    ${v.why}`);
  }
  console.error("\nThe API would return 500 on every route. Set these before deploying.");
  process.exit(1);
}

console.log(`All ${REQUIRED.filter((v) => !v.production || isProduction).length} required env variables present.`);

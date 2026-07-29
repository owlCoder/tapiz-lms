/**
 * Decides whether a destructive seed script is allowed to run against a given database (#195).
 *
 * Kept as a pure function, separate from the seed script itself, for one reason: this is the
 * check that stands between a script full of `DELETE` statements and a production database.
 * A guard that cannot be tested in isolation is a guard nobody verifies, and the failure mode
 * here is losing real data, so it is worth the extra file.
 *
 * The policy is allow-list, not deny-list. Recognizing production by name would mean every
 * future database is treated as safe until someone remembers to add it; instead nothing is
 * writable unless it positively identifies as local or dev.
 */

export interface SeedTargetEnv {
  databaseUrl?: string | undefined;
  dbHost?: string | undefined;
  nodeEnv?: string | undefined;
}

export type SeedTargetVerdict =
  | { allowed: true; target: string }
  | { allowed: false; reason: string };

/** Loopback and container-host forms. A database here is by definition a developer's own. */
const LOCAL_PATTERN = /localhost|127\.0\.0\.1|\[::1\]|host\.docker\.internal/;

/**
 * `dev` or `staging` as a whole word within the host.
 *
 * The word boundaries matter: a bare `/dev/` substring match would also accept a host like
 * `production-device-db`, which is precisely the kind of near-miss this guard exists to catch.
 */
const DEV_PATTERN = /(?:^|[^a-z])(?:dev|development|staging|test)(?:[^a-z]|$)/;

/**
 * Reduces a connection string to just its hostname.
 *
 * Matching against the whole string is unsafe: every other part of a URL is attacker- or
 * accident-controlled in a way the host is not. `postgres://dev:pw@prod.aivencloud.com/defaultdb`
 * contains "dev" in the *username*, so a whole-string match reads a production host as a
 * developer's own database and lets the seed script delete rows in it. Only the host decides
 * which server the writes land on, so only the host is allowed to answer the question.
 *
 * A bare `DB_HOST` is not a URL and is returned unchanged. An unparseable value is returned
 * unchanged too, which leaves it to be judged as-is and rejected unless it independently looks
 * local or dev.
 */
function hostOf(raw: string): string {
  if (!raw.includes("://")) return raw;
  try {
    return new URL(raw).hostname;
  } catch {
    return raw;
  }
}

export function checkSeedTarget(env: SeedTargetEnv): SeedTargetVerdict {
  // NODE_ENV is checked first and unconditionally: if the environment declares itself as
  // production, no host string should be able to argue otherwise.
  if (env.nodeEnv === "production") {
    return { allowed: false, reason: "Refusing to seed: NODE_ENV=production." };
  }

  // DATABASE_URL takes priority over DB_HOST, matching how the connection is actually built
  // in Infrastructure/db/index.ts. Checking the host while the pool connects via the URL
  // would validate one database and write to another.
  const raw = env.databaseUrl?.trim() || env.dbHost?.trim() || "";
  if (raw === "") {
    return {
      allowed: false,
      reason:
        "Refusing to seed: no database configured. Set DB_HOST or DATABASE_URL in apps/api/.env.",
    };
  }

  // Only the hostname is examined; credentials, database name and query parameters in a
  // connection string must never be able to vouch for the server being written to.
  const target = hostOf(raw).toLowerCase();
  if (!LOCAL_PATTERN.test(target) && !DEV_PATTERN.test(target)) {
    return {
      allowed: false,
      reason:
        `Refusing to seed: "${redact(raw)}" is not recognized as a local or dev database. ` +
        "This script writes demo accounts with a known password and deletes rows on --reset, " +
        "so it must never run against production.",
    };
  }

  return { allowed: true, target };
}

/**
 * Strips credentials from a connection string before it reaches a log line.
 *
 * The guard's error message quotes the target back to the operator so they can see what was
 * rejected, and a `DATABASE_URL` carries a password in that same string.
 *
 * Everything up to the LAST `@` before the path is removed. A password may legitimately contain
 * `@` (it is percent-encoded in a well-formed URL, but not every value in a `.env` is), and
 * stopping at the first one would leave the remainder of the password in the message.
 */
export function redact(value: string): string {
  return value.replace(/\/\/[^/]*@/, "//***@");
}

import { createHmac } from "node:crypto";
import { createChallenge, randomInt, verifySolution } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/pbkdf2";
import type { Context } from "hono";
import { getReadyValkeyClient } from "../../Infrastructure/cache/valkeyClient";

/**
 * Keeps scripts out of sign-in, sign-up and password-reset requests with an ALTCHA
 * proof-of-work challenge: self-hosted, no third party, no tracking.
 *
 * The check is OFF until `ALTCHA_HMAC_KEY` is set, so deploying this code changes nothing by
 * itself. Turn it on only after the web app that sends the solution is live.
 *
 * The Android apps cannot solve a challenge yet, so requests that declare themselves as one of
 * them (and carry no browser `Origin`) are let through unless `ALTCHA_ANDROID_EXEMPT=off`. A
 * script can imitate that header; switch the exemption off once the apps send a solution.
 */
export const BOT_CHECK_HEADER = "x-tapiz-altcha";

const ALGORITHM = "PBKDF2/SHA-256";
/** PBKDF2 iterations per attempt, and the range the answer is picked from. */
const COST = 1_000;
const MIN_COUNTER = 1_000;
const MAX_COUNTER = 3_000;
const LIFETIME_MS = 10 * 60 * 1000;
const MAX_PAYLOAD_LENGTH = 4_000;

/** Fallback for spent solutions while Valkey is unreachable; per instance. */
const spentLocally = new Map<string, number>();

function secret(): string | null {
  return process.env.ALTCHA_HMAC_KEY?.trim() || null;
}

export function botCheckEnabled(): boolean {
  return secret() !== null;
}

/** Separate keys for the two signatures, both derived from the configured secret. */
function key(purpose: "challenge" | "solution"): string {
  return createHmac("sha256", secret() ?? "").update(`altcha:${purpose}`).digest("hex");
}

export function createBotChallenge() {
  return createChallenge({
    algorithm: ALGORITHM,
    cost: COST,
    counter: randomInt(MAX_COUNTER, MIN_COUNTER),
    deriveKey,
    expiresAt: new Date(Date.now() + LIFETIME_MS),
    hmacSignatureSecret: key("challenge"),
    hmacKeySignatureSecret: key("solution"),
  });
}

/** True the first time a solution is seen. A Valkey outage must not lock everybody out. */
async function claim(signature: string): Promise<boolean> {
  const now = Date.now();
  for (const [known, until] of spentLocally) if (until <= now) spentLocally.delete(known);
  if (spentLocally.has(signature)) return false;
  spentLocally.set(signature, now + LIFETIME_MS);
  try {
    const client = await getReadyValkeyClient();
    return (await client.set(`altcha:spent:${signature}`, "1", "PX", LIFETIME_MS, "NX")) === "OK";
  } catch {
    return true;
  }
}

async function isValidSolution(payload: string): Promise<boolean> {
  if (payload.length > MAX_PAYLOAD_LENGTH) return false;
  try {
    const { challenge, solution } = JSON.parse(Buffer.from(payload, "base64").toString("utf8"));
    const result = await verifySolution({
      challenge,
      solution,
      deriveKey,
      hmacSignatureSecret: key("challenge"),
      hmacKeySignatureSecret: key("solution"),
    });
    return result.verified && (await claim(String(challenge.signature)));
  } catch {
    return false;
  }
}

function isExemptApp(c: Context): boolean {
  if (process.env.ALTCHA_ANDROID_EXEMPT === "off") return false;
  const client = c.req.header("x-tapiz-client");
  return (client === "android" || client === "android-admin") && !c.req.header("origin");
}

/** True when the request may go on: the check is off, the caller is exempt, or it solved one. */
export async function passesBotCheck(c: Context): Promise<boolean> {
  if (!botCheckEnabled() || isExemptApp(c)) return true;
  const payload = c.req.header(BOT_CHECK_HEADER);
  return payload !== undefined && (await isValidSolution(payload));
}

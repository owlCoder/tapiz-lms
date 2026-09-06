import { test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";

/*
 * Locks in the migration from `bcryptjs` to native `bcrypt` (2026-09-06): every password hash
 * already stored in the database was produced by `bcryptjs`, and this codebase never forces a
 * reset on upgrade — native `bcrypt` must keep verifying them unchanged. `$2a$`/`$2b$` are the
 * same digest algorithm; the prefix only matters for a historical 8-bit string-length overflow
 * bug that never applies to passwords under bcrypt's own 72-byte truncation limit (enforced by
 * `authSchemas.ts`'s shared password rule). These fixture hashes were generated once with
 * `bcryptjs@3.0.3` and pasted here as plain strings — they are not regenerated at test time,
 * so a change to the native library's verification behavior would actually be caught.
 */

const PASSWORD = "correct horse battery staple 42!";

// bcryptjs@3.0.3's hashSync(PASSWORD, 10) — a $2b$ hash, the prefix bcryptjs actually emits today.
const BCRYPTJS_2B_HASH = "$2b$10$a4QMOtBBv1S/LS2U2VCCDO6MdMQnpEDS35WPVA9DwMjA8yFMK.x5O";

// The same digest, relabeled $2a$ — this codebase's config.ts comment documents "existing
// $2a$12$ hashes stay valid", from before bcryptjs defaulted to $2b$. $2a$/$2b$ share the same
// digest computation for any password under the 72-byte truncation limit, so relabeling the
// prefix on an already-known-good hash is a valid way to construct a $2a$ fixture without
// depending on which minor-version argument a given bcryptjs release honors.
const LEGACY_2A_HASH = BCRYPTJS_2B_HASH.replace("$2b$", "$2a$");

test("native bcrypt verifies an existing $2b$ hash produced by bcryptjs", async () => {
  assert.equal(await bcrypt.compare(PASSWORD, BCRYPTJS_2B_HASH), true);
});

test("native bcrypt verifies an existing $2a$ hash produced by bcryptjs", async () => {
  assert.equal(await bcrypt.compare(PASSWORD, LEGACY_2A_HASH), true);
});

test("native bcrypt rejects the wrong password against a bcryptjs-produced hash", async () => {
  assert.equal(await bcrypt.compare("wrong password", BCRYPTJS_2B_HASH), false);
});

test("a hash produced by native bcrypt round-trips through native bcrypt", async () => {
  const hash = await bcrypt.hash(PASSWORD, 10);
  assert.match(hash, /^\$2b\$10\$/);
  assert.equal(await bcrypt.compare(PASSWORD, hash), true);
  assert.equal(await bcrypt.compare("wrong password", hash), false);
});

test("bcrypt's 72-byte truncation applies the same way native bcrypt did before", async () => {
  // authSchemas.ts's shared password rule caps input at 72 bytes for exactly this reason —
  // this pins the truncation behavior itself, not just that a short password round-trips.
  const seventyTwoAs = "a".repeat(72);
  const hash = await bcrypt.hash(seventyTwoAs, 10);
  assert.equal(await bcrypt.compare(seventyTwoAs + "anything after this is ignored", hash), true);
});

/**
 * Prints a currently-valid TOTP code for a dev account, so a 2FA-protected role can be logged into
 * locally without an authenticator app.
 *
 * Faculty-manager and super-admin login require TOTP unconditionally (the strategy branches on
 * whether `totp_secret` exists, not on `two_factor_enabled`), so clearing the flag is not enough to
 * get past the prompt. This reads the secret the account already has and derives the same code an
 * authenticator would, using the app's own TOTP parameters (`Infrastructure/utils/totpHelper.ts`:
 * SHA1, 6 digits, 30s).
 *
 * Dev only — it reads `apps/api/.env`, which points at the dev database instance. Run from `apps/api`:
 *   node scripts/dev-totp.mjs [email]
 */
import "dotenv/config";
import mysql from "mysql2/promise";
import * as OTPAuth from "otpauth";

const email = process.argv[2] ?? "manager@example.com";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // DB_SSL_CA holds the inline PEM string, not a path — pass it straight through.
  ssl: process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA, rejectUnauthorized: true } : undefined,
});

// The account may be a faculty manager or a super admin; try both tables.
const queries = [
  { table: "faculty_managers", sql: `select totp_secret from faculty_managers where email = ?` },
  { table: "super_admins", sql: `select totp_secret from super_admins where email = ?` },
];

let secret = null;
let source = null;
for (const q of queries) {
  const [rows] = await pool.query(q.sql, [email]).catch(() => [null]);
  if (rows?.[0]?.totp_secret) {
    secret = rows[0].totp_secret;
    source = q.table;
    break;
  }
}
await pool.end();

if (!secret) {
  console.error(`No TOTP secret found for ${email}. Log in once to run through TOTP setup first.`);
  process.exit(1);
}

const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret), digits: 6, period: 30 });
const secondsLeft = 30 - Math.floor((Date.now() / 1000) % 30);

console.log(`${email}  (${source})`);
console.log(`  code:   ${totp.generate()}   valid ${secondsLeft}s`);
console.log(`  next:   ${totp.generate({ timestamp: Date.now() + 30_000 })}`);

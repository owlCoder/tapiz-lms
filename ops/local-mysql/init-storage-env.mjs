import { randomBytes } from "node:crypto";
import { open, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// Writes ops/local-mysql/storage.env for running tapiz-services/storage against the isolated local
// stack (its own PostgreSQL + MinIO), and points ops/local-mysql/api.env at it with the same
// shared secret. Fresh secrets; no production value is ever read or copied.
const directory = dirname(fileURLToPath(import.meta.url));
const parse = (text) => Object.fromEntries(text.split("\n").map((line) => /^([A-Z0-9_]+)=(.*)$/.exec(line)).filter(Boolean).map((m) => [m[1], m[2]]));
const infra = parse(await readFile(join(directory, ".env"), "utf8"));
const apiPath = join(directory, "api.env");
const apiText = await readFile(apiPath, "utf8");
const api = parse(apiText);
if (!infra.STORAGE_DB_PASSWORD || !infra.MINIO_ROOT_PASSWORD) throw new Error("Run init-env.mjs first.");
if (!api.JWT_SECRET) throw new Error("Run init-api-env.mjs first.");
if (api.STORAGE_SERVICE_URL) {
  console.error("ops/local-mysql/api.env already points at a storage service; nothing was changed.");
  process.exit(1);
}

const secret = () => randomBytes(32).toString("hex");
const serviceSecret = secret();
const contents = [
  "NODE_ENV=development",
  "PORT=3005",
  "CLIENT_URL=http://localhost:5173",
  `DATABASE_URL=postgres://tapiz_storage_local:${infra.STORAGE_DB_PASSWORD}@127.0.0.1:15432/tapiz_storage_local`,
  "MINIO_ENDPOINT=http://127.0.0.1:19000",
  `MINIO_BUCKET=${infra.MINIO_BUCKET ?? "tapiz-local"}`,
  `MINIO_LOCAL_ACCESS_KEY_ID=${infra.MINIO_ROOT_USER ?? "tapizlocal"}`,
  `MINIO_LOCAL_SECRET_ACCESS_KEY=${infra.MINIO_ROOT_PASSWORD}`,
  `STORAGE_SERVICE_SECRET=${serviceSecret}`,
  // The admin plane verifies LMS access tokens, so it shares the local API's JWT secret.
  `STORAGE_LMS_JWT_SECRET=${api.JWT_SECRET}`,
  "ADMIN_AUTH_DEV_BYPASS=false",
  `INTERNAL_HMAC_SECRET=${secret()}`,
  `CRON_SECRET=${secret()}`,
  "",
].join("\n");

const handle = await open(join(directory, "storage.env"), "wx", 0o600).catch((error) => {
  if (error?.code === "EEXIST") {
    console.error("ops/local-mysql/storage.env already exists; it was left unchanged.");
    process.exit(1);
  }
  throw error;
});
await handle.writeFile(contents, "utf8");
await handle.close();
// Replace the empty placeholders init-api-env.mjs wrote (append when an older api.env has none).
const storageLines = {
  FILE_STORAGE_ENABLED: "true",
  STORAGE_SERVICE_URL: "http://127.0.0.1:3005",
  STORAGE_SERVICE_SECRET: serviceSecret,
};
let updated = apiText;
for (const [name, value] of Object.entries(storageLines)) {
  const line = new RegExp(`^${name}=.*$`, "m");
  updated = line.test(updated) ? updated.replace(line, `${name}=${value}`) : `${updated.replace(/\n?$/, "\n")}${name}=${value}\n`;
}
await writeFile(apiPath, updated, { encoding: "utf8", mode: 0o600 });
console.log("Created ops/local-mysql/storage.env (mode 0600) and pointed api.env at http://127.0.0.1:3005.");

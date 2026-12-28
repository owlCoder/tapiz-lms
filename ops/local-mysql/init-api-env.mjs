import { randomBytes } from "node:crypto";
import { open, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// Writes ops/local-mysql/api.env for running apps/api against the isolated local stack.
// Fresh secrets every time; production values are never copied. File storage points at the local
// MinIO bucket. Mail and PDF/Excel targets are written EMPTY rather than left out: `src/index.ts`
// imports `dotenv/config`, which fills every missing key from apps/api/.env, and that file may
// hold real service URLs or bucket keys. An explicit empty value is never overwritten.
const directory = dirname(fileURLToPath(import.meta.url));
const infra = Object.fromEntries((await readFile(join(directory, ".env"), "utf8"))
  .split("\n").map((line) => /^([A-Z_]+)=(.*)$/.exec(line)).filter(Boolean).map((m) => [m[1], m[2]]));
if (!infra.MYSQL_USER || !infra.MYSQL_PASSWORD || !infra.MINIO_ROOT_PASSWORD) throw new Error("Run init-env.mjs first.");
const secret = () => randomBytes(32).toString("hex");
const contents = [
  "NODE_ENV=development",
  "TAPIZ_LOCAL_STACK=tapiz-mysql-local",
  "PORT=3001",
  "DOCS_PORT=3001",
  "DB_HOST=127.0.0.1",
  "DB_PORT=13306",
  `DB_USER=${infra.MYSQL_USER}`,
  `DB_PASSWORD=${infra.MYSQL_PASSWORD}`,
  "DB_NAME=tapiz_app",
  "DB_SSL=false",
  "DB_SSL_CA=",
  "DB_POOL_MAX=10",
  "VALKEY_URL=redis://127.0.0.1:16379",
  "CACHE_PREFIX=tapiz-local",
  `JWT_SECRET=${secret()}`,
  `JWT_REFRESH_SECRET=${secret()}`,
  `CRON_SECRET=${secret()}`,
  `INTEGRATION_SECRET_KEY=${secret()}`,
  `SIS_SYNC_ENCRYPTION_KEY=${secret()}`,
  "CLIENT_URL=http://localhost:5173",
  "LOG_LEVEL=info",
  "FILE_STORAGE_ENABLED=true",
  "STORAGE_S3_ENDPOINT=http://127.0.0.1:19000",
  `STORAGE_S3_BUCKET=${infra.MINIO_BUCKET ?? "tapiz-local"}`,
  "STORAGE_S3_REGION=us-east-1",
  `STORAGE_S3_ACCESS_KEY_ID=${infra.MINIO_ROOT_USER ?? "tapizlocal"}`,
  `STORAGE_S3_SECRET_ACCESS_KEY=${infra.MINIO_ROOT_PASSWORD}`,
  ...["MAIL_SERVICE_URL", "MAIL_SERVICE_SECRET", 
    "PDF_SERVICE_URL", "PDF_SERVICE_SECRET", "EXCEL_SERVICE_URL",
    "ABLY_API_KEY", "DATABASE_URL",
    "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_ANALYTICS_TOKEN"].map((name) => `${name}=`),
  "",
].join("\n");

const target = join(directory, "api.env");
try {
  const handle = await open(target, "wx", 0o600);
  await handle.writeFile(contents, "utf8");
  await handle.close();
  console.log("Created ops/local-mysql/api.env (mode 0600).");
} catch (error) {
  if (error?.code !== "EEXIST") throw error;
  console.error("ops/local-mysql/api.env already exists; it was left unchanged.");
  process.exitCode = 1;
}

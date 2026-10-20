import { randomBytes } from "node:crypto";
import { open, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const directory = dirname(fileURLToPath(import.meta.url));
const envPath = join(directory, ".env");
const password = () => randomBytes(32).toString("hex");
const contents = [
  "MYSQL_ROOT_PASSWORD=" + password(),
  "MYSQL_DATABASE=tapiz_local",
  "MYSQL_USER=tapiz_local",
  "MYSQL_PASSWORD=" + password(),
  "",
  "STORAGE_DB_PASSWORD=" + password(),
  "",
  "MINIO_ROOT_USER=tapizlocal",
  "MINIO_ROOT_PASSWORD=" + password(),
  "MINIO_BUCKET=tapiz-local",
  "",
].join("\n");

let handle;
let created = false;
try {
  handle = await open(envPath, "wx", 0o600);
  created = true;
  await handle.chmod(0o600);
  await handle.writeFile(contents, "utf8");
  await handle.close();
  console.log("Created ops/local-mysql/.env with fresh local credentials (mode 0600).");
} catch (error) {
  await handle?.close().catch(() => {});
  if (error?.code === "EEXIST") {
    console.error("ops/local-mysql/.env already exists; it was left unchanged.");
    process.exitCode = 1;
  } else {
    if (created) await unlink(envPath).catch(() => {});
    console.error("Could not create ops/local-mysql/.env.");
    process.exitCode = 1;
  }
}

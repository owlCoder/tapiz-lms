/**
 * End-to-end proof-of-work script for the Docker Compose local stack.
 * Exercises the supported v2 flows for the Docker Compose local stack. Run AFTER:
 *   1. docker compose up -d   (from tapiz-services/ root)
 *   2. npm run db:push -w tapiz-storage-service   (applies schema)
 *   3. node storage/scripts/seed-local.mjs
 *   4. npm run dev -w tapiz-storage-service        (service on :3005)
 *
 * Usage: node storage/scripts/verify-e2e.mjs
 *
 * Requires STORAGE_SERVICE_SECRET to match the running service's .env, and
 * (for the admin-endpoint step) ADMIN_AUTH_DEV_BYPASS=true is set on the
 * service process — this script sends no real JWT, relying on the
 * documented dev-only bypass described in adminAuth.ts.
 */
import "dotenv/config";
import { createHash } from "node:crypto";

const BASE = process.env.STORAGE_BASE_URL ?? "http://localhost:3005";
const SECRET = process.env.STORAGE_SERVICE_SECRET ?? "";
const SCOPE = "lms/faculty:42/subject:301";

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
  console.log(`  OK: ${msg}`);
}

async function main() {
  console.log("== 1. v2 presigned upload flow ==");
  const content = Buffer.from("%PDF-1.4\n%mock pdf content for e2e test\n");
  const sha256 = createHash("sha256").update(content).digest("hex");

  const initRes = await fetch(`${BASE}/api/v2/uploads`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-secret": SECRET },
    body: JSON.stringify({
      scope: SCOPE,
      fileName: "test-e2e.pdf",
      mimeType: "application/pdf",
      size: content.byteLength,
      sha256,
      actor: "e2e-script",
    }),
  });
  const init = await initRes.json();
  assert(
    initRes.status === 201,
    `init status 201 (got ${initRes.status}: ${JSON.stringify(init)})`,
  );
  assert(init.strategy === "single", "strategy=single for small file");
  console.log("  sessionId:", init.sessionId);

  const putRes = await fetch(init.url, {
    method: "PUT",
    headers: init.headers,
    body: content,
  });
  assert(putRes.ok, `PUT to presigned URL succeeded (status ${putRes.status})`);

  const completeRes = await fetch(
    `${BASE}/api/v2/uploads/${init.sessionId}/complete`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-secret": SECRET },
      body: JSON.stringify({}),
    },
  );
  const complete = await completeRes.json();
  assert(
    completeRes.status === 201,
    `complete status 201 (got ${completeRes.status}: ${JSON.stringify(complete)})`,
  );
  assert(complete.scanStatus === "pending", "scanStatus=pending after upload");
  console.log("  fileId:", complete.fileId);

  console.log("== 2. download-url + byte round-trip ==");
  const dlUrlRes = await fetch(
    `${BASE}/api/v2/files/${complete.fileId}/download-url?scope=${encodeURIComponent(SCOPE)}`,
    {
      headers: { "x-api-secret": SECRET },
    },
  );
  const dlUrl = await dlUrlRes.json();
  assert(dlUrlRes.status === 200, "download-url status 200");
  const bytesRes = await fetch(dlUrl.url);
  const bytes = Buffer.from(await bytesRes.arrayBuffer());
  assert(bytes.equals(content), "downloaded bytes match uploaded bytes");

  console.log("== 3. admin endpoints (quotas + statistics) ==");
  const putQuotaRes = await fetch(
    `${BASE}/api/admin/quotas/${encodeURIComponent("lms/faculty:42/subject:301")}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer dev-bypass",
      },
      body: JSON.stringify({ limitBytes: 1073741824, softThresholdPct: 80 }),
    },
  );
  assert(
    putQuotaRes.status === 200,
    `PUT admin quota status 200 (got ${putQuotaRes.status})`,
  );

  const quotaRes = await fetch(
    `${BASE}/api/v2/quota?scope=${encodeURIComponent(SCOPE)}`,
    {
      headers: { "x-api-secret": SECRET },
    },
  );
  const quota = await quotaRes.json();
  assert(quota.effectiveLimitBytes === 1073741824, "quota reflects admin PUT");
  assert(quota.definedAt === SCOPE, "definedAt matches the scope we just set");

  const statsRes = await fetch(`${BASE}/api/admin/statistics`, {
    headers: { Authorization: "Bearer dev-bypass" },
  });
  const stats = await statsRes.json();
  assert(statsRes.status === 200, "GET admin statistics status 200");
  assert(stats.totalFiles >= 1, "statistics.totalFiles >= 1");

  console.log("== 4. direct upload + content download ==");
  const form = new FormData();
  form.set(
    "file",
    new Blob([content], { type: "application/pdf" }),
    "direct-test.pdf",
  );
  form.set("scope", SCOPE);
  form.set("actor", "e2e-script");
  form.set("folder", "materials");
  const directUploadRes = await fetch(`${BASE}/api/v2/files`, {
    method: "POST",
    headers: { "x-api-secret": SECRET },
    body: form,
  });
  const directUpload = await directUploadRes.json();
  assert(
    directUploadRes.status === 201,
    `direct upload status 201 (got ${directUploadRes.status}: ${JSON.stringify(directUpload)})`,
  );
  assert(
    typeof directUpload.fileId === "string",
    "direct upload returns fileId",
  );
  assert(directUpload.name === "direct-test.pdf", "direct upload returns name");

  const directContentRes = await fetch(
    `${BASE}/api/v2/files/${directUpload.fileId}/content?scope=${encodeURIComponent(SCOPE)}`,
    {
      headers: { "x-api-secret": SECRET },
    },
  );
  const directBytes = Buffer.from(await directContentRes.arrayBuffer());
  assert(directContentRes.status === 200, "direct content download status 200");
  assert(
    directBytes.equals(content),
    "direct downloaded bytes match uploaded bytes",
  );

  const directDeleteRes = await fetch(
    `${BASE}/api/v2/files/${directUpload.fileId}?scope=${encodeURIComponent(SCOPE)}`,
    {
      method: "DELETE",
      headers: { "x-api-secret": SECRET, "x-actor": "e2e-script" },
    },
  );
  const directDelete = await directDeleteRes.json();
  assert(
    directDeleteRes.status === 200 && directDelete.success === true,
    "direct delete returns {success:true}",
  );

  const uploadDeleteRes = await fetch(
    `${BASE}/api/v2/files/${complete.fileId}?scope=${encodeURIComponent(SCOPE)}`,
    {
      method: "DELETE",
      headers: { "x-api-secret": SECRET, "x-actor": "e2e-script" },
    },
  );
  const uploadDelete = await uploadDeleteRes.json();
  assert(
    uploadDeleteRes.status === 200 && uploadDelete.success === true,
    "presigned upload cleanup returns {success:true}",
  );

  console.log("\nALL CHECKS PASSED");
}

main().catch((err) => {
  console.error("\nVERIFICATION FAILED:", err);
  process.exit(1);
});

/**
 * Seeds local dev data after `docker compose up -d` + `npm run db:push`:
 *  - storage_providers row pointing at the local MinIO endpoint
 *  - a global file_type_policies default row (so uploads aren't rejected
 *    with an empty fail-closed allowlist)
 *  - a small quota on a test scope, to exercise /api/v2/quota + /api/v2/usage
 *
 * Run: node scripts/seed-local.mjs   (after `npm run build`, or via ts-node —
 * this script is plain JS against the compiled dist output for simplicity).
 */
import "dotenv/config";
import { Client } from "pg";

const MINIO_ENDPOINT = process.env.MINIO_ENDPOINT ?? "http://localhost:9000";
const MINIO_BUCKET = process.env.MINIO_BUCKET ?? "tapiz-storage-local";

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  await client.query(
    `INSERT INTO storage_providers (id, kind, endpoint, region, bucket, credentials_ref, is_default)
     VALUES ($1, 's3', $2, 'auto', $3, 'MINIO_LOCAL', true)
     ON CONFLICT (id) DO UPDATE SET endpoint = EXCLUDED.endpoint, bucket = EXCLUDED.bucket, is_default = true`,
    ["minio-local", MINIO_ENDPOINT, MINIO_BUCKET],
  );

  await client.query(
    `INSERT INTO file_type_policies (scope_prefix, allowed_ext, allowed_mime, set_by)
     VALUES ('', $1, $2, 'seed-script')
     ON CONFLICT (scope_prefix) DO UPDATE SET allowed_ext = EXCLUDED.allowed_ext, allowed_mime = EXCLUDED.allowed_mime`,
    [
      ["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "png", "jpg", "jpeg", "gif", "webp", "json", "zip"],
      [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/plain",
        "image/png",
        "image/jpeg",
        "image/gif",
        "image/webp",
        "application/json",
        "application/zip",
        "application/x-zip-compressed",
      ],
    ],
  );

  await client.query(
    `INSERT INTO quotas (scope, limit_bytes, soft_threshold_pct, set_by)
     VALUES ('lms/faculty:42', 21474836480, 80, 'seed-script')
     ON CONFLICT (scope) DO UPDATE SET limit_bytes = EXCLUDED.limit_bytes`,
  );

  // Cloudflare R2 free tier: 10 GB storage, 1M Class A ops/mo, 10M Class B ops/mo.
  // Local MinIO has no such cap itself, but seeding this exercises the same
  // provider-quota guard that runs for real against `r2-primary` in production.
  await client.query(
    `INSERT INTO provider_limits (provider_id, storage_bytes_limit, class_a_ops_limit, class_b_ops_limit, soft_threshold_pct, set_by)
     VALUES ('minio-local', 10737418240, 1000000, 10000000, 90, 'seed-script')
     ON CONFLICT (provider_id) DO UPDATE SET
       storage_bytes_limit = EXCLUDED.storage_bytes_limit,
       class_a_ops_limit = EXCLUDED.class_a_ops_limit,
       class_b_ops_limit = EXCLUDED.class_b_ops_limit`,
  );

  // No default global expiry: files are kept until deleted. Remove the
  // 365-day policy older seeds created; scoped admin policies stay.
  await client.query(
    `DELETE FROM lifecycle_policies WHERE scope_prefix = '' AND rule->>'type' = 'expire_after_days'`,
  );

  console.log("[seed] storage_providers: minio-local (default)");
  console.log("[seed] file_type_policies: global default row");
  console.log("[seed] quotas: lms/faculty:42 = 20 GiB");
  console.log("[seed] provider_limits: minio-local = R2 free-tier caps (10GB / 1M / 10M), 90% threshold");
  console.log("[seed] lifecycle_policies: no global expiry (removed if present)");

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

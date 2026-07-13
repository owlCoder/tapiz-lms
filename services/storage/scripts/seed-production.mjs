/**
 * Seeds the production Neon database (one-time, before first real upload):
 *  - storage_providers row pointing at Cloudflare R2 (r2-primary)
 *  - a global file_type_policies default row (so uploads aren't rejected
 *    with an empty fail-closed allowlist)
 *  - provider_limits for R2's free tier (10GB storage, 1M Class A ops/mo,
 *    10M Class B ops/mo) so usage past the free allotment is blocked, not
 *    silently billed
 *  - global lifecycle_policies retention (365 days, academic-year cycle)
 *
 * Unlike scripts/seed-local.mjs, this does NOT seed a test quota row — real
 * per-faculty/university quotas are pushed automatically by
 * LicenseSnapshotService.syncBindingSnapshot() in tapiz-lms/apps/api whenever
 * a license is issued/activated/changed (see licenseShared.ts's
 * resolveStorageQuotaBytes()).
 *
 * Run once against the production DATABASE_URL:
 *   DATABASE_URL=<neon prod url> R2_ENDPOINT=<...> R2_BUCKET=tapiz-storage-prod \
 *     node scripts/seed-production.mjs
 */
import "dotenv/config";
import { Client } from "pg";

const R2_ENDPOINT = process.env.R2_ENDPOINT;
const R2_BUCKET = process.env.R2_BUCKET ?? "tapiz-storage-prod";

if (!R2_ENDPOINT) {
  console.error("Missing R2_ENDPOINT env var (Cloudflare R2 jurisdiction-specific endpoint URL)");
  process.exit(1);
}

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  await client.query(
    `INSERT INTO storage_providers (id, kind, endpoint, region, bucket, credentials_ref, is_default)
     VALUES ($1, 's3', $2, 'auto', $3, 'R2_PRIMARY', true)
     ON CONFLICT (id) DO UPDATE SET endpoint = EXCLUDED.endpoint, bucket = EXCLUDED.bucket, is_default = true`,
    ["r2-primary", R2_ENDPOINT, R2_BUCKET],
  );

  await client.query(
    `INSERT INTO file_type_policies (scope_prefix, allowed_ext, allowed_mime, set_by)
     VALUES ('', $1, $2, 'seed-production')
     ON CONFLICT (scope_prefix) DO UPDATE SET allowed_ext = EXCLUDED.allowed_ext, allowed_mime = EXCLUDED.allowed_mime`,
    [
      ["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "png", "jpg", "jpeg", "gif", "zip"],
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
        "application/zip",
        "application/x-zip-compressed",
      ],
    ],
  );

  // Cloudflare R2 free tier: 10 GB storage, 1M Class A ops/mo, 10M Class B ops/mo.
  await client.query(
    `INSERT INTO provider_limits (provider_id, storage_bytes_limit, class_a_ops_limit, class_b_ops_limit, soft_threshold_pct, set_by)
     VALUES ('r2-primary', 10737418240, 1000000, 10000000, 90, 'seed-production')
     ON CONFLICT (provider_id) DO UPDATE SET
       storage_bytes_limit = EXCLUDED.storage_bytes_limit,
       class_a_ops_limit = EXCLUDED.class_a_ops_limit,
       class_b_ops_limit = EXCLUDED.class_b_ops_limit`,
  );

  // Global retention: every file is permanently purged 365 days after upload
  // (academic-year cycle, Oct-Oct). No trash bin — hardDeleteFile runs directly.
  const existingLifecycle = await client.query(
    `SELECT id FROM lifecycle_policies WHERE scope_prefix = '' AND rule->>'type' = 'expire_after_days'`,
  );
  if (existingLifecycle.rows.length === 0) {
    await client.query(
      `INSERT INTO lifecycle_policies (scope_prefix, rule, enabled)
       VALUES ('', '{"type": "expire_after_days", "days": 365}'::jsonb, true)`,
    );
  }

  console.log("[seed] storage_providers: r2-primary (default) ->", R2_ENDPOINT, R2_BUCKET);
  console.log("[seed] file_type_policies: global default row");
  console.log("[seed] provider_limits: r2-primary = R2 free-tier caps (10GB / 1M / 10M), 90% threshold");
  console.log("[seed] lifecycle_policies: global expire_after_days=365 (academic-year retention)");
  console.log("[seed] NOTE: no quota rows seeded — real quotas sync automatically from LMS license issuance");

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

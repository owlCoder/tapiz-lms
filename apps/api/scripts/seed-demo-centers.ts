/**
 * Dev-only fixture seed for the API keys, API lifecycle and data-quality centers.
 *
 * It is intentionally idempotent and uses the codex-demo marker so it never
 * touches existing non-fixture rows. Run only against the configured dev DB.
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { pool } from "../src/Infrastructure/db/index";
import { checkSeedTarget } from "../src/shared/seedTarget";

const MARKER = "codex-demo-20260810";
const now = new Date();
const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000);
const ahead = (days: number) => new Date(now.getTime() + days * 86_400_000);

async function seed(): Promise<void> {
  const target = checkSeedTarget({
    databaseUrl: process.env.DATABASE_URL,
    dbHost: process.env.DB_HOST,
    nodeEnv: process.env.NODE_ENV,
  });
  if (!target.allowed) throw new Error(target.reason);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const keyFixtures = [
      { name: "Demo SIS bridge", secret: "tp_live_demo_sis_bridge_20260810", prefix: "a1b2c3d4e5f60708", scopes: ["grades:read", "students:read"], lastUsedAt: ago(48), requestCount: 184, revokedAt: null },
      { name: "Demo reporting read-only", secret: "tp_live_demo_reporting_20260810", prefix: "1122334455667788", scopes: ["attendance:read"], lastUsedAt: ago(12), requestCount: 42, revokedAt: null },
      { name: "Legacy SIS connector (demo)", secret: "tp_live_demo_legacy_20260810", prefix: "legacy1234", scopes: ["students:read"], lastUsedAt: ago(240), requestCount: 9, revokedAt: ago(72) },
    ];

    const keyIds: number[] = [];
    for (const fixture of keyFixtures) {
      const keyHash = createHash("sha256").update(fixture.secret).digest("hex");
      const result = await client.query(
        `insert into api_keys ("name","keyHash","keyPrefix","facultyId","scopes","createdBy","createdAt","lastUsedAt","revokedAt","requestCount")
         values ($1,$2,$3,3,$4,5,$5,$6,$7,$8)
         on conflict ("keyHash") do update set
           "name"=excluded."name", "keyPrefix"=excluded."keyPrefix", "scopes"=excluded."scopes",
           "facultyId"=excluded."facultyId", "lastUsedAt"=excluded."lastUsedAt",
           "revokedAt"=excluded."revokedAt", "requestCount"=excluded."requestCount"
         returning id`,
        [fixture.name, keyHash, fixture.prefix, fixture.scopes, ago(300), fixture.lastUsedAt, fixture.revokedAt, fixture.requestCount],
      );
      keyIds.push(result.rows[0].id as number);
    }

    const versionFixtures = [
      { slug: "integrations", version: "v1", status: "current", releaseAt: ago(24 * 120), deprecationAt: null, sunsetAt: null, migrationUrl: null, notes: "Stable production contract for demo integrations." },
      { slug: "integrations", version: "v2", status: "deprecated", releaseAt: ago(24 * 30), deprecationAt: ahead(60), sunsetAt: null, migrationUrl: "https://docs.tapiz.local/migrations/integrations-v2", notes: "Move SIS consumers to the versioned student and grade resources." },
      { slug: "reporting", version: "v1", status: "sunset", releaseAt: ago(24 * 240), deprecationAt: ago(24 * 90), sunsetAt: ago(24 * 15), migrationUrl: "https://docs.tapiz.local/migrations/reporting-v1", notes: "Retired demo contract kept for migration visibility." },
    ];

    const versionIds: number[] = [];
    for (const fixture of versionFixtures) {
      const result = await client.query(
        `insert into api_contract_versions (slug,version,status,release_at,deprecation_at,sunset_at,migration_url,notes,created_by,updated_by)
         values ($1,$2,$3,$4,$5,$6,$7,$8,5,5)
         on conflict (slug,version) do update set
           status=excluded.status, release_at=excluded.release_at, deprecation_at=excluded.deprecation_at,
           sunset_at=excluded.sunset_at, migration_url=excluded.migration_url, notes=excluded.notes,
           updated_by=5, updated_at=now()
         returning id`,
        [fixture.slug, fixture.version, fixture.status, fixture.releaseAt, fixture.deprecationAt, fixture.sunsetAt, fixture.migrationUrl, fixture.notes],
      );
      versionIds.push(result.rows[0].id as number);
    }

    const changeFixtures = [
      { versionId: versionIds[0], path: "/integrations/v1/students", field: "studentId", changeType: "added", breaking: false, summary: "Stable student identifier is returned for downstream reconciliation.", migrationNotes: "No migration required." },
      { versionId: versionIds[1], path: "/integrations/v2/grades", field: "score", changeType: "changed", breaking: true, summary: "Score is normalized to a numeric value.", migrationNotes: "Update consumers before the sunset date." },
      { versionId: versionIds[2], path: "/integrations/v1/reporting", field: null, changeType: "removed", breaking: true, summary: "Legacy reporting export has reached sunset.", migrationNotes: "Use the current analytics export." },
    ];
    for (const fixture of changeFixtures) {
      await client.query(
        `insert into api_contract_changes (version_id,path,field,change_type,breaking,summary,migration_notes)
         select $1,$2,$3,$4,$5,$6,$7
         where not exists (select 1 from api_contract_changes where version_id=$1 and path=$2::varchar and summary=$6::text)`,
        [fixture.versionId, fixture.path, fixture.field, fixture.changeType, fixture.breaking, fixture.summary, fixture.migrationNotes],
      );
    }

    for (let index = 0; index < keyIds.length; index += 1) {
      await client.query(
        `insert into api_change_subscriptions (api_key_id,channel,active,created_by)
         values ($1,'in_app',$2,5)
         on conflict (api_key_id,channel) do update set active=excluded.active, updated_at=now()`,
        [keyIds[index], index < 2],
      );
    }

    const existingRun = await client.query("select id from data_quality_runs where error_code=$1 limit 1", [MARKER]);
    let runId = existingRun.rows[0]?.id as number | undefined;
    if (!runId) {
      const result = await client.query(
        `insert into data_quality_runs (university_id,faculty_id,initiated_by,status,started_at,finished_at,summary,error_code)
         values (null,3,5,'completed',$1,$2,$3,$4) returning id`,
        [ago(3), ago(2.5), JSON.stringify({ total: 4, critical: 1, high: 1, medium: 1, low: 1 }), MARKER],
      );
      runId = result.rows[0].id as number;
    }

    const exceptionFixtures = [
      { code: "student_missing_faculty", entity: "student", entityId: 701, fingerprint: `${MARKER}-student-701`, severity: "critical", status: "open", details: { studentEmail: "demo.student@tapiz.local", issue: "Student is not linked to a faculty." } },
      { code: "subject_invalid_department", entity: "subject", entityId: 412, fingerprint: `${MARKER}-subject-412`, severity: "high", status: "acknowledged", details: { subjectCode: "DEMO-412", issue: "Department reference is no longer active." } },
      { code: "api_key_scope_mismatch", entity: "api_key", entityId: keyIds[0], fingerprint: `${MARKER}-key-${keyIds[0]}`, severity: "medium", status: "resolved", details: { keyName: "Demo SIS bridge", issue: "Key scope is broader than the demo integration needs." } },
      { code: "legacy_contract_stale", entity: "api_contract_version", entityId: versionIds[2], fingerprint: `${MARKER}-contract-${versionIds[2]}`, severity: "low", status: "stale", details: { contract: "reporting/v1", issue: "No findings in the latest source scan." } },
    ];

    for (const fixture of exceptionFixtures) {
      const resolvedAt = fixture.status === "resolved" ? ago(1) : null;
      await client.query(
        `insert into data_quality_exceptions
           (run_id,university_id,faculty_id,check_code,entity_type,entity_id,fingerprint,severity,details,status,assignee_id,resolution_note,first_seen_at,last_seen_at,resolved_at,resolved_by)
         values ($1,null,3,$2,$3,$4,$5,$6,$7,$8,5,$9,$10,$11,$12,$13)
         on conflict (fingerprint) do update set
           run_id=excluded.run_id, details=excluded.details, status=excluded.status, assignee_id=excluded.assignee_id,
           resolution_note=excluded.resolution_note, last_seen_at=excluded.last_seen_at,
           resolved_at=excluded.resolved_at, resolved_by=excluded.resolved_by, updated_at=now()`,
        [runId, fixture.code, fixture.entity, fixture.entityId, fixture.fingerprint, fixture.severity, JSON.stringify(fixture.details), fixture.status, fixture.status === "resolved" ? "Resolved in demo remediation preview" : null, ago(72), ago(2), resolvedAt, fixture.status === "resolved" ? 5 : null],
      );
    }

    await client.query("COMMIT");
    console.log(JSON.stringify({ marker: MARKER, facultyId: 3, createdBy: 5, keyIds, versionIds, runId }));
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});

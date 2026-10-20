import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { buildSchemaInventory } from "../scripts/modernization/schemaInventory";
import { assertPolicyCoverage } from "../scripts/modernization/migrationPolicy";

const repo = join(__dirname, "../../..");

test("inventory includes every exported Drizzle table with structural metadata only", async () => {
  const inventory = buildSchemaInventory();
  const schemaDirectory = join(repo, "apps/api/src/Infrastructure/db/schema");
  const schemaSource = await readFile(join(schemaDirectory, "index.ts"), "utf8");
  const schemaFiles = (await readdir(schemaDirectory)).filter((file) => file.endsWith(".schema.ts"));
  const barrelFiles = [...schemaSource.matchAll(/export \* from ["']\.\/([^"']+)["']/g)].map((match) => `${match[1]}.ts`);
  assert.deepEqual(barrelFiles.sort(), schemaFiles.sort(), "every schema module should be exported by the schema barrel");
  assert.ok(inventory.tables.length > 100, `expected broad schema coverage; got ${inventory.tables.length}`);
  assert.ok(inventory.tables.some((table) => table.schema === "billing" && table.name === "invoices"));
  assert.ok(inventory.tables.every((table) => table.columns.length > 0));
  assert.ok(inventory.tables.every((table) => table.columns.every((column) =>
    typeof column.nullable === "boolean" && typeof column.hasDefault === "boolean" && typeof column.type === "string")));
  assert.ok(inventory.tables.some((table) => table.foreignKeys.length > 0));
  assert.ok(inventory.tables.some((table) => table.indexes.some((index) => index.partial && index.predicate)));
  assert.ok(inventory.tables.some((table) => table.columns.some((column) => column.isArray)));
  assert.ok(inventory.tables.some((table) => table.checks.length > 0));
  assert.equal(inventory.metadataOnly, true);
  assert.deepEqual(buildSchemaInventory(), inventory, "the report should be deterministic across runs");
  assert.deepEqual(
    inventory.tables.map((table) => table.name).filter((name, index, all) => all.indexOf(name) !== index),
    [],
  );
});

test("source declarations and composite/unique constraints are represented", async () => {
  const inventory = buildSchemaInventory();
  const schemaDirectory = join(repo, "apps/api/src/Infrastructure/db/schema");
  const files = (await readdir(schemaDirectory)).filter((file) => file.endsWith(".schema.ts"));
  const declaredTables = new Set<string>();
  for (const file of files) {
    const source = await readFile(join(schemaDirectory, file), "utf8");
    for (const match of source.matchAll(/export const \w+\s*=\s*(?:pgTable|\w+\.table)\(\s*["']([^"']+)["']/g)) {
      declaredTables.add(match[1]);
    }
  }
  const inventoriedTables = new Set(inventory.tables.map((table) => table.name));
  assert.deepEqual([...declaredTables].sort(), [...inventoriedTables].sort(), "every source-declared Drizzle table must be exported and inventoried");
  const referenceTaxonomies = inventory.tables.find((table) => table.name === "faculty_content_reference_taxonomies");
  assert.deepEqual(referenceTaxonomies?.primaryKey, ["reference_id", "taxonomy_id"]);
  const uniqueReference = inventory.tables.find((table) => table.name === "faculty_content_references")?.uniqueConstraints;
  assert.ok(uniqueReference?.some((constraint) => constraint.columns.includes("faculty_id") && constraint.columns.includes("content_type") && constraint.columns.includes("content_id")));
});

test("requested migration scope is explicit, while every other table remains review", () => {
  const inventory = buildSchemaInventory();
  const byName = new Map(inventory.tables.map((table) => [table.name, table]));
  for (const table of ["universities", "faculties", "departments", "chairs", "study_programs", "assistants", "students", "super_admins", "faculty_managers", "webauthn_credentials", "subjects", "student_subjects", "subject_assistants", "score_sheets", "score_columns", "score_rows", "score_cells"]) {
    assert.equal(byName.get(table)?.disposition, "migrate", `${table} should be in explicit migration scope`);
  }
  assert.equal(byName.get("licenses")?.disposition, "migrate");
  assert.equal(byName.get("licenses")?.rowSelection, "linked_institution_license_chain");
  for (const table of ["refresh_tokens", "notification_preferences", "question_banks", "practical_activities", "invoices", "invoice_lines", "invoice_number_seq"]) {
    assert.equal(byName.get(table)?.disposition, "review", `${table} requires an explicit decision`);
  }
  for (const table of ["sheet_versions", "sessions", "attendances", "attendance_summaries", "quizzes", "quiz_attempts", "attempt_answers", "documents", "materials", "material_attachments", "notifications", "notification_reads", "activity_logs", "audit_logs", "login_events"]) {
    assert.equal(byName.get(table)?.disposition, "exclude", `${table} is explicitly excluded`);
  }
  assert.equal(byName.get("refresh_tokens")?.policyReason.includes("live sessions"), true);
  for (const table of inventory.tables.filter((item) => item.disposition === "migrate" && item.name !== "licenses")) {
    assert.equal(table.rowSelection, "all", `${table.name} should copy all rows`);
  }
});

test("policy coverage fails closed on schema drift and limits licenses to required institution lineage", () => {
  assert.throws(() => assertPolicyCoverage(["subjects", "subjects"]), /Duplicate table names/);
  assert.throws(() => assertPolicyCoverage(["subjects", "unexpected_table"]), /Policy refers to a table missing/);
  const inventory = buildSchemaInventory();
  const universities = inventory.tables.find((table) => table.name === "universities");
  const licenses = inventory.tables.find((table) => table.name === "licenses");
  assert.ok(universities?.foreignKeys.some((foreignKey) => foreignKey.targetTable === "licenses"));
  assert.ok(inventory.tables.find((table) => table.name === "faculties")?.foreignKeys.some((foreignKey) => foreignKey.targetTable === "licenses"));
  assert.equal(licenses?.disposition, "migrate");
  assert.equal(licenses?.rowSelection, "linked_institution_license_chain");
  assert.match(licenses?.policyReason ?? "", /institution-linked licenses and the minimum supersedes_license_id ancestor chain/);
  assert.match(licenses?.policyReason ?? "", /omit unrelated licenses, invoices, and audit history/);
  assert.ok(licenses?.foreignKeys.some((foreignKey) => foreignKey.targetTable === "super_admins"));
  assert.ok(licenses?.foreignKeys.some((foreignKey) => foreignKey.columns.includes("supersedes_license_id") && foreignKey.targetTable === "licenses"));
  assert.equal(inventory.tables.find((table) => table.name === "invoices")?.disposition, "review");
  assert.equal(inventory.tables.find((table) => table.name === "audit_logs")?.disposition, "exclude");
  assert.ok(!inventory.migrationBoundaryForeignKeys.some((foreignKey) => foreignKey.targetTable === "licenses"));
  const rows = inventory.tables.find((table) => table.name === "score_rows");
  assert.ok(rows?.columns.some((column) => column.name === "studentId"));
  assert.ok(!rows?.foreignKeys.some((foreignKey) => foreignKey.columns.includes("studentId")));
  assert.ok(inventory.semanticLinks.some((link) => link.sourceTable === "score_rows" && link.sourceColumn === "studentId"));
  assert.ok(inventory.semanticLinks.some((link) => link.sourceTable === "quizzes" && link.sourceColumn === "scoreColumnId"));
});

test("extractor imports schema metadata directly without initializing the application or database", async () => {
  const source = await readFile(join(repo, "apps/api/scripts/modernization/schemaInventory.ts"), "utf8");
  assert.match(source, /Infrastructure\/db\/schema\/index/);
  assert.doesNotMatch(source, /Infrastructure\/db\/index|from ["'][^"']*app|dotenv|process\.env|new Pool|drizzle\(/);
});

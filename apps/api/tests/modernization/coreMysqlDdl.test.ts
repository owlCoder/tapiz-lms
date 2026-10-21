import assert from "node:assert/strict";
import test from "node:test";
import { buildSchemaInventory } from "../../scripts/modernization/schemaInventory";
import { compileCoreMysqlDdl, coreTableOrder } from "../../scripts/modernization/coreMysqlDdl";

const inventory = buildSchemaInventory();

test("emits all and only the 19 approved core tables in FK-safe order", () => {
  const ddl = compileCoreMysqlDdl(inventory);
  const created = [...ddl.matchAll(/CREATE TABLE `([^`]+)`/g)].map((match) => match[1]);
  assert.equal(created.length, 19);
  assert.equal(new Set(created).size, 19);
  assert.ok(created.indexOf("universities") < created.indexOf("faculties"));
  assert.ok(created.indexOf("faculties") < created.indexOf("departments"));
  assert.ok(created.indexOf("departments") < created.indexOf("chairs"));
  assert.ok(created.indexOf("subjects") < created.indexOf("student_subjects"));
  assert.ok(created.indexOf("score_sheets") < created.indexOf("score_cells"));
  assert.deepEqual(created, coreTableOrder(inventory));
  assert.ok(!created.includes("sessions"));
});

test("maps signed ids, UTC timestamp precision, charset, and case-sensitive collation", () => {
  const ddl = compileCoreMysqlDdl(inventory);
  assert.match(ddl, /`id` INT NOT NULL AUTO_INCREMENT/);
  assert.match(ddl, /`createdAt` DATETIME\(6\) NOT NULL/);
  assert.match(ddl, /`email` VARCHAR\(320\) NOT NULL/);
  assert.match(ddl, /`credential_id` VARCHAR\(1024\) CHARACTER SET ascii COLLATE ascii_bin NOT NULL/);
  assert.match(ddl, /DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin/);
  assert.match(ddl, /SET time_zone = '\+00:00'/);
  assert.match(ddl, /`counter` BIGINT NOT NULL/);
  assert.match(ddl, /`maxPoints` DOUBLE NULL/);
  assert.match(ddl, /`sessionTypeLimits` JSON NOT NULL/);
});

test("adds reviewed source relationship FKs and preserves score-sheet cascade", () => {
  const ddl = compileCoreMysqlDdl(inventory);
  assert.match(ddl, /FOREIGN KEY \(`universityId`\) REFERENCES `universities` \(`id`\)/);
  assert.match(ddl, /FOREIGN KEY \(`facultyId`\) REFERENCES `faculties` \(`id`\)/);
  assert.match(ddl, /FOREIGN KEY \(`departmentId`\) REFERENCES `departments` \(`id`\)/);
  assert.match(ddl, /FOREIGN KEY \(`chairId`\) REFERENCES `chairs` \(`id`\)/);
  assert.match(ddl, /FOREIGN KEY \(`departmentId`\) REFERENCES `departments` \(`id`\) ON DELETE SET NULL/);
  assert.match(ddl, /FOREIGN KEY \(`chairId`\) REFERENCES `chairs` \(`id`\) ON DELETE SET NULL/);
  assert.match(ddl, /FOREIGN KEY \(`faculty_id`\) REFERENCES `faculties` \(`id`\)/);
  assert.match(ddl, /FOREIGN KEY \(`subject_id`\) REFERENCES `subjects` \(`id`\) ON DELETE CASCADE/);
});

test("does not mutate inventory FK metadata when applying reviewed production overrides", () => {
  const changed = structuredClone(inventory);
  const before = JSON.stringify(changed);
  const sheetFk = changed.tables.find((table) => table.name === "score_sheets")!.foreignKeys.find((fk) => fk.columns[0] === "subject_id")!;
  const sourceDeleteAction = sheetFk.onDelete;
  compileCoreMysqlDdl(changed);
  assert.equal(sheetFk.onDelete, sourceDeleteAction);
  assert.equal(JSON.stringify(changed), before);
});

test("preserves the production student enrollment guard with nullable generated-key semantics", () => {
  const ddl = compileCoreMysqlDdl(inventory);
  assert.match(ddl, /`__unique_student_enrollment_guard` TINYINT GENERATED ALWAYS AS \(CASE WHEN `allowDuplicateIndex` = 0 THEN 1 ELSE NULL END\) STORED/);
  assert.match(ddl, /UNIQUE KEY `unique_student_enrollment` \(`smer`, `indexNumber`, `enrollmentYear`, `__unique_student_enrollment_guard`\)/);
});

test("fails closed on unsupported column types", () => {
  const changed = structuredClone(inventory);
  const assistant = changed.tables.find((table) => table.name === "assistants")!;
  assistant.columns.find((column) => column.name === "passwordHash")!.type = "bit varying";
  assert.throws(() => compileCoreMysqlDdl(changed), /Unsupported PostgreSQL type 'bit varying' at assistants.passwordHash/);
});

test("fails when an FK leaves the approved core boundary", () => {
  const changed = structuredClone(inventory);
  const chair = changed.tables.find((table) => table.name === "chairs")!;
  chair.foreignKeys[0]!.targetTable = "sessions";
  assert.throws(() => compileCoreMysqlDdl(changed), /leaves the approved core table set/);
});

test("fails when an approved table is missing from metadata", () => {
  const changed = structuredClone(inventory);
  changed.tables = changed.tables.filter((table) => table.name !== "score_cells");
  assert.throws(() => compileCoreMysqlDdl(changed), /missing=\[score_cells\]/);
});

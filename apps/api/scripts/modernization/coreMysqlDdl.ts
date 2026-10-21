import type { SchemaInventory } from "./schemaInventory";
import { loadSourceInventory } from "./sourceInventory";

const CORE_TABLES = [
  "universities", "faculties", "departments", "chairs", "study_programs", "licenses",
  "assistants", "students", "super_admins", "faculty_managers", "webauthn_credentials",
  "subjects", "student_subjects", "subject_assistants", "score_sheets", "score_columns",
  "score_rows", "score_cells", "plan_definitions",
] as const;

type Table = SchemaInventory["tables"][number];
type ForeignKey = Table["foreignKeys"][number];

const quote = (name: string): string => `\`${name.replace(/`/g, "``")}\``;
const keyName = (name: string): string => {
  if (name.length > 60) throw new Error(`MySQL constraint/index name exceeds 60 characters: ${name}`);
  return quote(name);
};

function mysqlType(table: string, column: Table["columns"][number]): string {
  const { name, type } = column;
  if (type === "serial") return "INT NOT NULL AUTO_INCREMENT";
  if (type === "integer") return "INT";
  if (type === "smallint") return "SMALLINT";
  if (type === "bigint") return "BIGINT";
  if (type === "boolean") return "TINYINT(1)";
  if (type === "double precision") return "DOUBLE";
  if (type === "jsonb") return "JSON";
  if (type === "timestamp with time zone") return "DATETIME(6)";
  if (type === "text") {
    if ((table === "faculty_managers" || table === "super_admins") && name === "email") return "VARCHAR(320)";
    if (table === "webauthn_credentials" && name === "credential_id") return "VARCHAR(1024) CHARACTER SET ascii COLLATE ascii_bin";
    if (column.unique) throw new Error(`No safe indexed-text target type is declared for ${table}.${name}`);
    return "LONGTEXT";
  }
  const varchar = /^varchar\((\d+)\)$/.exec(type);
  if (varchar) return `VARCHAR(${varchar[1]})`;
  throw new Error(`Unsupported PostgreSQL type '${type}' at ${table}.${name}`);
}

function extraForeignKeys(tableName: string): ForeignKey[] {
  const link = (columns: string[], targetTable: string, onDelete = "no action"): ForeignKey => ({
    name: `phase0_${tableName}_${columns.join("_")}_${targetTable}`,
    columns,
    targetSchema: "public",
    targetTable,
    targetColumns: ["id"],
    onDelete,
    onUpdate: "no action",
  });
  if (tableName === "assistants") return [
    link(["universityId"], "universities"), link(["facultyId"], "faculties"),
    link(["departmentId"], "departments", "set null"), link(["chairId"], "chairs", "set null"),
  ];
  if (tableName === "students") return [link(["universityId"], "universities"), link(["facultyId"], "faculties")];
  if (tableName === "faculty_managers") return [link(["faculty_id"], "faculties")];
  return [];
}

function allForeignKeys(table: Table): ForeignKey[] {
  const declared = table.foreignKeys.map((foreignKey) => ({
    ...foreignKey,
    columns: [...foreignKey.columns],
    targetColumns: [...foreignKey.targetColumns],
  }));
  if (table.name === "score_sheets") {
    // Production constraint is ON DELETE CASCADE; Drizzle's declaration is weaker.
    const subject = declared.find((fk) => fk.columns[0] === "subject_id");
    if (subject) subject.onDelete = "cascade";
  }
  return [...declared, ...extraForeignKeys(table.name)].sort((a, b) =>
    `${a.targetTable}.${a.columns.join(",")}`.localeCompare(`${b.targetTable}.${b.columns.join(",")}`));
}

function tableOrder(tables: Table[]): Table[] {
  const byName = new Map(tables.map((table) => [table.name, table]));
  const pending = new Set(tables.map((table) => table.name));
  const ordered: Table[] = [];
  while (pending.size) {
    const ready = [...pending].filter((name) => allForeignKeys(byName.get(name)!).every((fk) => fk.targetTable === name || !pending.has(fk.targetTable)))
      .sort((a, b) => a.localeCompare(b));
    if (!ready.length) throw new Error(`Core DDL has a foreign-key cycle: ${[...pending].sort().join(", ")}`);
    for (const name of ready) {
      ordered.push(byName.get(name)!);
      pending.delete(name);
    }
  }
  return ordered;
}

export function coreTableOrder(inventory: SchemaInventory = loadSourceInventory()): string[] {
  const coreNames = new Set<string>(CORE_TABLES);
  const core = inventory.tables.filter((table) => coreNames.has(table.name));
  const actual = new Set(core.map((table) => table.name));
  const missing = CORE_TABLES.filter((name) => !actual.has(name));
  if (missing.length || core.length !== CORE_TABLES.length) {
    throw new Error(`Core table inventory mismatch; missing=[${missing.join(", ")}]`);
  }
  for (const table of core) {
    for (const fk of allForeignKeys(table)) {
      if (fk.targetSchema !== "public" || !coreNames.has(fk.targetTable)) {
        throw new Error(`Foreign key ${fk.name ?? table.name} leaves the approved core table set`);
      }
    }
  }
  return tableOrder(core).map((table) => table.name);
}

function createTable(table: Table, coreNames: Set<string>): string {
  if (table.schema !== "public") throw new Error(`Unsupported schema '${table.schema}' for core table ${table.name}`);
  const clauses = table.columns.map((column) => {
    const nullable = column.nullable ? " NULL" : " NOT NULL";
    const autoIncrement = column.primaryKey && column.type === "serial" ? " AUTO_INCREMENT" : "";
    return `  ${quote(column.name)} ${mysqlType(table.name, column)}${autoIncrement ? "" : nullable}`;
  });
  if (table.primaryKey.length) clauses.push(`  PRIMARY KEY (${table.primaryKey.map(quote).join(", ")})`);

  const indexes = new Map<string, { name: string; columns: string[]; unique: boolean }>();
  for (const column of table.columns.filter((item) => item.unique)) {
    const name = column.uniqueName ?? `uq_${table.name}_${column.name}`;
    indexes.set(`${column.name}:unique`, { name, columns: [column.name], unique: true });
  }
  for (const constraint of table.uniqueConstraints) {
    const name = constraint.name ?? `uq_${table.name}_${constraint.columns.join("_")}`;
    indexes.set(`${constraint.columns.join(":")}:unique`, { name, columns: constraint.columns, unique: true });
  }
  for (const index of table.indexes) {
    if (index.partial || index.columns.includes("<expression>")) throw new Error(`Unsupported partial/expression index ${index.name ?? "(unnamed)"} on ${table.name}`);
    const signature = `${index.columns.join(":")}:${index.unique ? "unique" : "index"}`;
    indexes.set(signature, { name: index.name ?? `idx_${table.name}_${index.columns.join("_")}`, columns: index.columns, unique: index.unique });
  }
  for (const index of [...indexes.values()].sort((a, b) => a.name.localeCompare(b.name))) {
    const using = `${index.unique ? "UNIQUE " : ""}KEY ${keyName(index.name)} (${index.columns.map(quote).join(", ")})`;
    clauses.push(`  ${using}`);
  }

  for (const fk of allForeignKeys(table)) {
    if (fk.targetSchema !== "public" || !coreNames.has(fk.targetTable)) {
      throw new Error(`Foreign key ${fk.name ?? table.name} leaves the approved core table set`);
    }
    const name = fk.name ?? `fk_${table.name}_${fk.columns.join("_")}_${fk.targetTable}`;
    let action = "";
    if (fk.onDelete === "cascade") action = " ON DELETE CASCADE";
    else if (fk.onDelete === "set null") action = " ON DELETE SET NULL";
    else if (fk.onDelete && fk.onDelete !== "no action") throw new Error(`Unsupported ON DELETE '${fk.onDelete}' on ${name}`);
    clauses.push(`  CONSTRAINT ${keyName(name)} FOREIGN KEY (${fk.columns.map(quote).join(", ")}) REFERENCES ${quote(fk.targetTable)} (${fk.targetColumns.map(quote).join(", ")})${action}`);
  }

  if (table.name === "students") {
    clauses.push("  `__unique_student_enrollment_guard` TINYINT GENERATED ALWAYS AS (CASE WHEN `allowDuplicateIndex` = 0 THEN 1 ELSE NULL END) STORED");
    clauses.push("  UNIQUE KEY `unique_student_enrollment` (`smer`, `indexNumber`, `enrollmentYear`, `__unique_student_enrollment_guard`)");
  }
  return `CREATE TABLE ${quote(table.name)} (\n${clauses.join(",\n")}\n) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;`;
}

export function compileCoreMysqlDdl(inventory: SchemaInventory = loadSourceInventory()): string {
  const coreNames = new Set<string>(CORE_TABLES);
  const core = inventory.tables.filter((table) => coreNames.has(table.name));
  const actual = new Set(core.map((table) => table.name));
  const missing = CORE_TABLES.filter((name) => !actual.has(name));
  const unexpected = core.filter((table) => table.disposition !== "migrate").map((table) => table.name);
  if (missing.length || unexpected.length) throw new Error(`Core table inventory mismatch; missing=[${missing.join(", ")}], not-approved=[${unexpected.join(", ")}]`);
  if (core.length !== CORE_TABLES.length) throw new Error("Core table inventory contains duplicate table names");

  const order = coreTableOrder(inventory);
  const tablesByName = new Map(core.map((table) => [table.name, table]));
  const ordered = order.map((name) => tablesByName.get(name)!);
  const statements = ordered.map((table) => createTable(table, coreNames));
  return [
    "-- Phase-0 rehearsal schema only: metadata-derived, no data or runtime migrations.",
    "-- Defaults are omitted; this DDL is not an application-ready MySQL schema.",
    "-- DATETIME(6) values are UTC instants; set the connection/session time zone to +00:00.",
    "SET time_zone = '+00:00';",
    ...statements,
    "",
  ].join("\n\n").trimEnd() + "\n";
}

if (require.main === module) process.stdout.write(compileCoreMysqlDdl());

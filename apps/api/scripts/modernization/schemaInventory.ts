#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { is } from "drizzle-orm";
import { PgDialect, PgTable, getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../../src/Infrastructure/db/schema/index";
import { assertPolicyCoverage, getSemanticLinks, policyForTable, RowSelection } from "./migrationPolicy";

export interface SchemaInventory {
  source: string;
  metadataOnly: true;
  policySummary: Record<string, number>;
  migrationBoundaryForeignKeys: Array<{ sourceTable: string; sourceColumns: string[]; targetSchema: string; targetTable: string; targetColumns: string[] }>;
  semanticLinks: ReturnType<typeof getSemanticLinks>;
  tables: Array<{
    name: string;
    schema: string;
    disposition: "migrate" | "exclude" | "review";
    rowSelection: RowSelection;
    policyGroup: string;
    policyReason: string;
    columns: Array<{ name: string; type: string; nullable: boolean; hasDefault: boolean; primaryKey: boolean; unique: boolean; uniqueName: string | undefined; isArray: boolean; enumValues: string[] | undefined }>;
    primaryKey: string[];
    indexes: Array<{ name: string | undefined; unique: boolean; method: string | undefined; columns: string[]; partial: boolean; predicate: string | undefined }>;
    foreignKeys: Array<{ name: string | undefined; columns: string[]; targetSchema: string; targetTable: string; targetColumns: string[]; onDelete: string | undefined; onUpdate: string | undefined }>;
    uniqueConstraints: Array<{ name: string | undefined; columns: string[] }>;
    checks: Array<{ name: string | undefined; expression: string }>;
  }>;
}

function tableObjects(): PgTable[] {
  const exports: unknown[] = Object.values(schema);
  return exports.filter((value) => is(value, PgTable)) as PgTable[];
}

export function buildSchemaInventory(): SchemaInventory {
  const configs = tableObjects().map((table) => ({ table, config: getTableConfig(table) }));
  const tableNames = configs.map(({ config }) => config.name);
  assertPolicyCoverage(tableNames);

  const tables = configs.map(({ config }) => {
    const policy = policyForTable(config.name);
    const primaryKey = [...new Set([
      ...config.columns.filter((column) => column.primary).map((column) => column.name),
      ...config.primaryKeys.flatMap((constraint) => constraint.columns.map((column) => column.name)),
    ])];
    const foreignKeys = config.foreignKeys.map((foreignKey) => {
      const reference = foreignKey.reference();
      const target = reference.foreignTable;
      return {
        name: foreignKey.getName(),
        columns: reference.columns.map((column) => column.name),
        targetSchema: getTableConfig(target).schema ?? "public",
        targetTable: getTableConfig(target).name,
        targetColumns: reference.foreignColumns.map((column) => column.name),
        onDelete: foreignKey.onDelete,
        onUpdate: foreignKey.onUpdate,
      };
    });
    return {
      name: config.name,
      schema: config.schema ?? "public",
      disposition: policy.disposition,
      rowSelection: policy.rowSelection,
      policyGroup: policy.group,
      policyReason: policy.reason,
      columns: config.columns.map((column) => ({
        name: column.name,
        type: column.getSQLType(),
        nullable: !column.notNull && !column.primary,
        hasDefault: column.hasDefault,
        primaryKey: column.primary,
        unique: column.isUnique,
        uniqueName: column.uniqueName,
        isArray: column.getSQLType().endsWith("[]"),
        enumValues: column.enumValues,
      })),
      primaryKey,
      indexes: config.indexes.map((index) => ({
        name: index.config.name,
        unique: index.config.unique,
        method: index.config.method,
        columns: index.config.columns.map((item) => {
          const column = item as { name?: string };
          return column.name ?? "<expression>";
        }),
        partial: Boolean(index.config.where),
        predicate: index.config.where ? new PgDialect().sqlToQuery(index.config.where).sql : undefined,
      })),
      foreignKeys,
      uniqueConstraints: config.uniqueConstraints.map((constraint) => ({
        name: constraint.name,
        columns: constraint.columns.map((column) => column.name),
      })),
      checks: config.checks.map((check) => ({
        name: check.name,
        expression: new PgDialect().sqlToQuery(check.value).sql,
      })),
    };
  }).sort((a, b) => `${a.schema}.${a.name}`.localeCompare(`${b.schema}.${b.name}`));

  const policySummary = { migrate: 0, exclude: 0, review: 0 };
  for (const table of tables) policySummary[table.disposition] += 1;
  const migrationBoundaryForeignKeys = tables
    .filter((table) => table.disposition === "migrate")
    .flatMap((table) => table.foreignKeys
      .filter((foreignKey) => policyForTable(foreignKey.targetTable).disposition !== "migrate")
      .map((foreignKey) => ({
        sourceTable: table.name,
        sourceColumns: foreignKey.columns,
        targetSchema: foreignKey.targetSchema,
        targetTable: foreignKey.targetTable,
        targetColumns: foreignKey.targetColumns,
      })));
  return {
    source: "apps/api/src/Infrastructure/db/schema/index.ts",
    metadataOnly: true,
    policySummary,
    migrationBoundaryForeignKeys,
    semanticLinks: getSemanticLinks(),
    tables,
  };
}

async function main(): Promise<void> {
  const outputArg = process.argv.find((arg) => arg.startsWith("--output="))?.slice("--output=".length)
    ?? (process.argv.includes("--output") ? process.argv[process.argv.indexOf("--output") + 1] : undefined);
  if (!outputArg) throw new Error("Usage: tsx scripts/modernization/schemaInventory.ts --output <path>");
  const outputPath = resolve(process.cwd(), outputArg);
  const inventory = buildSchemaInventory();
  await writeFile(outputPath, `${JSON.stringify(inventory, null, 2)}\n`, "utf8");
  process.stdout.write(`Wrote metadata inventory: ${outputPath} (${inventory.tables.length} tables; ${inventory.policySummary.review} review)\n`);
}

if (require.main === module) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}

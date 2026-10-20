#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { getSemanticLinks, RowSelection } from "./migrationPolicy";
import { loadSourceInventory } from "./sourceInventory";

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


/** Export the checksum-verified PostgreSQL source inventory captured before the runtime port.
 * Never infer source columns from the now-native MySQL runtime schema.
 */
export function buildSchemaInventory(): SchemaInventory {
  return loadSourceInventory();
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

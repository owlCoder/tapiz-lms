import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import type { SchemaInventory } from "./schemaInventory";
import { policyForTable } from "./migrationPolicy";

// Immutable reviewed PostgreSQL source metadata. Runtime MySQL schema changes must not
// silently change which source columns/types/rows the migration reads or compares.
const SOURCE_SHA256 = "3424593a270fb715cff51818d3caa687c5d47695f91182e19c28d4826aebf6f1";
const envelope = z.object({ metadataOnly: z.literal(true), tables: z.array(z.object({
  name: z.string(), schema: z.string(), disposition: z.enum(["migrate", "exclude", "review"]),
  rowSelection: z.string(), columns: z.array(z.object({ name: z.string(), type: z.string() })),
  primaryKey: z.array(z.string()),
})) });

export function loadSourceInventory(): SchemaInventory {
  const bytes = readFileSync(resolve(__dirname, "../../../../docs/modernization/schema-inventory.json"));
  if (createHash("sha256").update(bytes).digest("hex") !== SOURCE_SHA256) throw new Error("Reviewed source metadata changed; review and version the migration before copying.");
  const parsed: unknown = JSON.parse(bytes.toString("utf8"));
  const checked = envelope.parse(parsed);
  for (const table of checked.tables) {
    const policy = policyForTable(table.name);
    if (table.disposition !== policy.disposition || table.rowSelection !== policy.rowSelection) throw new Error("Reviewed source scope differs from current migration policy.");
  }
  return parsed as SchemaInventory;
}

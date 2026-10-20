import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Client } from "pg";
import { buildSchemaInventory } from "./schemaInventory";
import { inspectSource, readSourceConfig } from "./sourcePreflight";
import { sourceRowPredicate } from "./sourceSelection";

const quote = (identifier: string): string => `"${identifier.replaceAll('"', '""')}"`;

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const envPath = args[args.indexOf("--env") + 1];
  const output = args[args.indexOf("--output") + 1];
  if (!args.includes("--env") || !args.includes("--output") || !envPath || !output) {
    throw new Error("Usage: sourceAudit.ts --env <private-file> --output <new-metadata-report> [--allow-privileged-readonly]");
  }
  const config = readSourceConfig(resolve(envPath));
  // A single session, UTF-8, UTC and source-level read-only startup settings inherited.
  config.options += " -c TimeZone=UTC -c client_encoding=UTF8";
  const client = new Client(config);
  try {
    await client.connect();
    const preflight = await inspectSource(client, { database: String(config.database), user: String(config.user) }, args.includes("--allow-privileged-readonly"));
    if (preflight.missingTables.length) throw new Error("Expected source table missing.");
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const started = Date.now();
    try {
      const columns = (await client.query(`SELECT n.nspname AS schema, c.relname AS table, a.attname AS name,
          format_type(a.atttypid,a.atttypmod) AS type, a.attnotnull AS not_null
        FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE c.relkind IN ('r','p') AND n.nspname IN ('public','billing') AND a.attnum>0 AND NOT a.attisdropped
        ORDER BY 1,2,a.attnum`)).rows;
      const indexes = (await client.query(`SELECT n.nspname AS schema, c.relname AS table, ic.relname AS name,
          i.indisunique AS unique, i.indisprimary AS primary, (i.indpred IS NOT NULL) AS partial,
          ARRAY(SELECT coalesce(a.attname,'<expression>') FROM unnest(i.indkey) WITH ORDINALITY k(attnum,position)
            LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum=k.attnum ORDER BY k.position) AS columns
        FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid JOIN pg_class ic ON ic.oid=i.indexrelid
          JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname IN ('public','billing') ORDER BY 1,2,3`)).rows;
      const foreignKeys = (await client.query(`SELECT n.nspname AS schema, c.relname AS table, co.conname AS name,
          tn.nspname AS target_schema, tc.relname AS target_table,
          ARRAY(SELECT a.attname FROM unnest(co.conkey) WITH ORDINALITY k(attnum,position)
            JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum=k.attnum ORDER BY k.position) AS columns,
          ARRAY(SELECT a.attname FROM unnest(co.confkey) WITH ORDINALITY k(attnum,position)
            JOIN pg_attribute a ON a.attrelid=tc.oid AND a.attnum=k.attnum ORDER BY k.position) AS target_columns,
          co.confdeltype AS delete_action, co.confupdtype AS update_action
        FROM pg_constraint co JOIN pg_class c ON c.oid=co.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
          JOIN pg_class tc ON tc.oid=co.confrelid JOIN pg_namespace tn ON tn.oid=tc.relnamespace
        WHERE co.contype='f' AND n.nspname IN ('public','billing') ORDER BY 1,2,3`)).rows;
      const counts: Record<string, string> = {};
      const textBounds: Record<string, Record<string, number | null>> = {};
      for (const table of buildSchemaInventory().tables.filter(table => table.disposition === "migrate")) {
        if (Date.now() - started > 30000) throw new Error("Source metadata snapshot exceeded budget.");
        const relation = `${quote(table.schema)}.${quote(table.name)}`;
        const predicate = sourceRowPredicate(table);
        const filter = predicate ? ` WHERE ${predicate}` : "";
        counts[table.name] = (await client.query<{ count: string }>(`SELECT count(*)::text AS count FROM ${relation}${filter}`)).rows[0].count;
        // Aggregate lengths only, never actual user fields; informs lossless MySQL types.
        if (["super_admins", "faculty_managers", "licenses"].includes(table.name)) {
          const texts = table.columns.filter(column => column.type === "text");
          if (texts.length) textBounds[table.name] = (await client.query(`SELECT ${texts.map(column => `max(char_length(${quote(column.name)})) AS ${quote(column.name)}`).join(",")} FROM ${relation}${filter}`)).rows[0];
        }
      }
      const gradeIntegrity = (await client.query(`SELECT
        (SELECT count(*)::text FROM public.score_cells c LEFT JOIN public.score_rows r ON r.id=c.row_id LEFT JOIN public.score_columns col ON col.id=c.column_id WHERE r.id IS NULL OR col.id IS NULL) AS missing_cell_parents,
        (SELECT count(*)::text FROM public.score_cells c JOIN public.score_rows r ON r.id=c.row_id JOIN public.score_columns col ON col.id=c.column_id WHERE r.sheet_id<>col.sheet_id) AS cross_sheet_cells,
        (SELECT count(*)::text FROM (SELECT row_id,column_id FROM public.score_cells GROUP BY row_id,column_id HAVING count(*)>1) d) AS duplicate_cell_pairs,
        (SELECT count(*)::text FROM public.score_rows WHERE "studentId" IS NULL) AS unlinked_rows,
        (SELECT count(*)::text FROM public.score_rows r LEFT JOIN public.students s ON s.id=r."studentId" WHERE r."studentId" IS NOT NULL AND s.id IS NULL) AS unmatched_student_rows,
        (SELECT count(*)::text FROM public.score_columns WHERE formula IS NOT NULL AND formula<>'') AS formula_columns`)).rows[0];
      const report = {
        metadataOnly: true, aggregateCountsOnly: true, capturedAt: new Date().toISOString(),
        readOnlyPreflight: preflight, counts, textBounds, gradeIntegrity, columns, indexes, foreignKeys,
        formulaEvaluationVerified: false, dataCopyPerformed: false,
      };
      // Exclusive file creation: repeated audits never replace another snapshot silently.
      await writeFile(resolve(output), JSON.stringify(report, null, 2) + "\n", { flag: "wx", mode: 0o600 });
      process.stdout.write(JSON.stringify({ counts, gradeIntegrity, sourceTableCount: preflight.catalogTableCount, formulaEvaluationVerified: false, dataCopyPerformed: false }, null, 2) + "\n");
    } finally { await client.query("ROLLBACK"); }
  } finally { await client.end(); }
}

if (require.main === module) main().catch(() => {
  process.stderr.write("Source audit failed (details redacted). No source writes or row export were performed.\n");
  process.exitCode = 1;
});

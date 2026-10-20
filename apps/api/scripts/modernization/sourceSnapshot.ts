import { Client, types } from "pg";
import { loadSourceInventory } from "./sourceInventory";
import { inspectSource, readSourceConfig } from "./sourcePreflight";
import { digestRows, parseSafeJson } from "./rowCodec";
import { sourceRowPredicate } from "./sourceSelection";

export type SnapshotRows = Record<string, Array<Record<string, unknown>>>;
const quote = (name: string): string => `"${name.replaceAll('"', '""')}"`;

/** All row values remain in this local process. Only approved tables are queried. */
export async function readSourceSnapshot(path: string, allowPrivilegedReadOnly: boolean): Promise<SnapshotRows> {
  const config = readSourceConfig(path);
  config.options += " -c TimeZone=UTC -c client_encoding=UTF8";
  const originalParser = types.getTypeParser;
  // Do not allow pg Date conversion to truncate microseconds or JSON.parse to round numbers.
  config.types = { getTypeParser: (oid: number, format?: "text" | "binary") => {
    if (format !== "binary" && [20, 1114, 1184, 114, 3802].includes(oid)) return (value: string) => value;
    return originalParser(oid, format);
  } };
  const client = new Client(config);
  try {
    await client.connect();
    const report = await inspectSource(client, { database: String(config.database), user: String(config.user) }, allowPrivilegedReadOnly);
    if (report.missingTables.length) throw new Error("Missing approved source tables.");
    const rows: SnapshotRows = {};
    const tables = loadSourceInventory().tables.filter(table => table.disposition === "migrate");
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const started = Date.now();
    let bytes = 0;
    try {
      for (const table of tables) {
        const relation = `${quote(table.schema)}.${quote(table.name)}`;
        const selected: Array<Record<string, unknown>> = [];
        if (!table.primaryKey.includes("id")) throw new Error("Unsupported source pagination key.");
        let lastId = -2147483649;
        const predicate = sourceRowPredicate(table);
        const licenseFilter = predicate ? ` AND ${predicate}` : "";
        for (;;) {
          if (Date.now() - started > 30000) throw new Error("Source snapshot exceeded its time budget.");
          const page = (await client.query(`SELECT * FROM ${relation} WHERE id>$1::bigint${licenseFilter} ORDER BY id LIMIT 500`, [lastId])).rows as Array<Record<string, unknown>>;
          if (!page.length) break;
          bytes += Buffer.byteLength(JSON.stringify(page));
          if (bytes > 32 * 1024 * 1024 || selected.length + page.length > 50000) throw new Error("Source snapshot exceeds local rehearsal memory/row budget.");
          for (const row of page) {
            for (const column of table.columns.filter(column => column.type === "jsonb")) {
              if (row[column.name] !== null) row[column.name] = parseSafeJson(String(row[column.name]));
            }
            selected.push(row);
          }
          lastId = Number(page.at(-1)?.id);
          if (!Number.isSafeInteger(lastId)) throw new Error("Invalid source pagination identity.");
        }
        // Exact columns, types, PK uniqueness and losslessness checked before any target insert.
        digestRows(table, selected, "postgres");
        rows[table.name] = selected;
      }
      const licenseIds = new Set(rows.licenses.map(row => row.id));
      if (rows.licenses.some(row => row.supersedes_license_id !== null && !licenseIds.has(row.supersedes_license_id))) {
        throw new Error("Approved license subset has an unresolved historical lineage FK; no automatic history copying.");
      }
      return rows;
    } finally { await client.query("ROLLBACK"); }
  } finally { await client.end(); }
}

import { eq, getTableColumns, inArray, type SQL } from "drizzle-orm";
import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { MySqlTable, MySqlColumn } from "drizzle-orm/mysql-core";
import type { MySqlUpdateSetSource } from "drizzle-orm/mysql-core/query-builders/update";
import type { Db } from "../../db";

type DbTransaction = Parameters<Parameters<Db["transaction"]>[0]>[0];
type WriteHandle = Db | DbTransaction;
type TableWithNumericId = MySqlTable & { id: MySqlColumn };
type Insert<T extends TableWithNumericId> = InferInsertModel<T>;
type Row<T extends TableWithNumericId> = InferSelectModel<T>;

/** Read the row-array member returned by native mysql2 Drizzle execute(). */
export function mysqlRows<T>(result: unknown): T[] {
  if (!Array.isArray(result) || !Array.isArray(result[0])) {
    throw new Error("Expected a native mysql2 Drizzle [rows, fields] result");
  }
  return result[0] as T[];
}

/** Read mysql2's affectedRows from a native execute() result header. */
export function mysqlAffectedRows(result: unknown): number {
  if (!Array.isArray(result) || !result[0] || typeof result[0] !== "object") {
    throw new Error("Expected a native mysql2 Drizzle [resultHeader, fields] result");
  }
  const affectedRows = (result[0] as { affectedRows?: unknown }).affectedRows;
  if (typeof affectedRows !== "number") throw new Error("MySQL result header has no affectedRows");
  return affectedRows;
}

function idColumn<T extends MySqlTable>(table: T) {
  const id = getTableColumns(table).id;
  if (!id) throw new Error("Repository write helper requires an id primary key");
  return id;
}

/** Drizzle skips `undefined` and throws "No values to set" when that leaves an update empty. */
export function hasUpdateValues(data: object): boolean {
  return Object.values(data).some((value) => value !== undefined);
}

/** Insert and re-read a row in one transaction using MySQL's generated id. */
export async function insertAndReturn<T extends TableWithNumericId>(
  db: WriteHandle,
  table: T,
  data: Insert<T>,
): Promise<Row<T>> {
  return db.transaction(async (tx) => {
    const inserted = await tx.insert(table).values(data as T["$inferInsert"]).$returningId() as unknown as Array<{ id: number }>;
    const id = inserted[0]?.id;
    if (!Number.isSafeInteger(id)) throw new Error("Insert did not return a signed integer id");
    const [row] = await tx.select().from(table).where(eq(idColumn(table), id)).for("update");
    if (!row) throw new Error(`Inserted row ${id} could not be read back`);
    return row as Row<T>;
  });
}

/**
 * Lock matching rows, update by their captured ids, and re-read those ids before commit.
 * With nothing to change the matching rows come back as they are.
 */
export async function updateAndReturn<T extends TableWithNumericId>(
  db: WriteHandle,
  table: T,
  data: MySqlUpdateSetSource<T>,
  where: SQL | undefined,
): Promise<Row<T>[]> {
  if ("id" in data) throw new Error("Repository write helper does not permit changing primary ids");
  if (!where) throw new Error("Repository write helper requires an explicit update predicate");
  // Generated columns (the guard columns behind conditional uniques) are computed by MySQL, which
  // rejects any value for them. A whole loaded entity carries them, so drop them here once.
  const columns = getTableColumns(table) as Record<string, { generated?: unknown }>;
  const writable = Object.fromEntries(Object.entries(data).filter(([key]) => !columns[key]?.generated)) as MySqlUpdateSetSource<T>;
  return db.transaction(async (tx) => {
    const rows = await tx.select().from(table).where(where).for("update");
    if (!rows.length) return [];
    if (!hasUpdateValues(writable)) return rows as Row<T>[];
    const ids = rows.map((row) => signedId((row as Row<T> & { id: number }).id));
    await tx.update(table).set(writable).where(inArray(idColumn(table), ids));
    return await tx.select().from(table).where(inArray(idColumn(table), ids)) as Row<T>[];
  });
}

/** Lock matching rows and return that pre-delete snapshot after deleting captured ids. */
export async function deleteAndReturn<T extends TableWithNumericId>(
  db: WriteHandle,
  table: T,
  where: SQL | undefined,
): Promise<Row<T>[]> {
  if (!where) throw new Error("Repository write helper requires an explicit delete predicate");
  return db.transaction(async (tx) => {
    const rows = await tx.select().from(table).where(where).for("update");
    if (!rows.length) return [];
    const ids = rows.map((row) => signedId((row as Row<T> & { id: number }).id));
    await tx.delete(table).where(inArray(idColumn(table), ids));
    return rows as Row<T>[];
  });
}

function signedId(id: unknown): number {
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < -2_147_483_648 || id > 2_147_483_647) {
    throw new Error("Repository write helper requires a signed INT id");
  }
  return id;
}

import { resolve } from "node:path";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";

/**
 * Drops and recreates the disposable `tapiz_runtime_test` database on the local stack, then applies
 * every versioned migration. Used before the MySQL integration tests (`TAPIZ_MYSQL_TEST=1`).
 *
 *   npx tsx --env-file=<runtime test env> scripts/modernization/resetRuntimeTestDb.ts
 *
 * Refuses anything but the local gateway and the dedicated test user/database, checked both in the
 * environment and against what the server itself reports.
 */
async function main(): Promise<void> {
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  if (process.env.DATABASE_URL || DB_HOST !== "127.0.0.1" || DB_PORT !== "13306"
    || DB_USER !== "tapiz_runtime_test" || DB_NAME !== "tapiz_runtime_test") {
    throw new Error("Refusing target: only the local tapiz_runtime_test database can be reset.");
  }

  const connection = await mysql.createConnection({
    host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, database: DB_NAME, timezone: "Z",
  });
  try {
    const [[identity]] = await connection.query<mysql.RowDataPacket[]>("SELECT DATABASE() db, CURRENT_USER() user, VERSION() version");
    if (identity.db !== "tapiz_runtime_test" || !String(identity.user).startsWith("tapiz_runtime_test@") || !String(identity.version).startsWith("8.4.")) {
      throw new Error("Refusing target: server identity is not the local MySQL 8.4 test database.");
    }
    await connection.query("DROP DATABASE `tapiz_runtime_test`");
    await connection.query("CREATE DATABASE `tapiz_runtime_test` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin");
    await connection.query("USE `tapiz_runtime_test`");
    await migrate(drizzle(connection), { migrationsFolder: resolve(__dirname, "../../drizzle") });
    const [[tables]] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT COUNT(*) count FROM information_schema.tables WHERE table_schema = DATABASE()",
    );
    console.log(JSON.stringify({ database: "tapiz_runtime_test", tables: tables.count, migrated: true }));
  } finally {
    await connection.end();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});

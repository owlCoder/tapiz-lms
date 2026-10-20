import { coreTableOrder } from "./coreMysqlDdl";
import { LOCAL_MARKER, openLocalMysqlTarget, type LocalMysqlTarget } from "./localMysqlTarget";

export async function resetVerifiedLocalTarget(target: LocalMysqlTarget): Promise<void> {
  const tables = await target.rows("SELECT JSON_OBJECT('name',table_name) FROM information_schema.tables WHERE table_schema=DATABASE();");
  if (!tables.length) return;
  const allowed = new Set([...coreTableOrder(), "_tapiz_local_migration"]);
  if (tables.some(table => typeof table.name !== "string" || !allowed.has(table.name))
    || !tables.some(table => table.name === "_tapiz_local_migration")) throw new Error("Local reset refused: unknown/unmarked tables.");
  const markers = await target.rows("SELECT JSON_OBJECT('id',id,'marker',marker,'state',state) FROM `_tapiz_local_migration`;");
  if (markers.length !== 1 || markers[0].id !== 1 || markers[0].marker !== LOCAL_MARKER
    || !["initialized", "copied", "verified"].includes(String(markers[0].state))) throw new Error("Local reset refused: marker mismatch.");
  // Child-first drops only the explicit approved local rehearsal schema. No source connector
  // or source configuration is imported by this command. No volume deletion or FK disabling.
  await target.run([...coreTableOrder().reverse(), "_tapiz_local_migration"].map(name => `DROP TABLE IF EXISTS \`${name}\`;`).join("\n"));
}

if (require.main === module) {
  if (process.argv.length !== 2) {
    process.stderr.write("Local reset accepts no source credentials or arbitrary target arguments.\n");
    process.exitCode = 1;
  } else openLocalMysqlTarget().then(resetVerifiedLocalTarget).then(() => {
    process.stdout.write("Dedicated local MySQL rehearsal tables reset; source connections were not opened.\n");
  }).catch(() => {
    process.stderr.write("Local reset refused or failed (details redacted); no source operation was performed.\n");
    process.exitCode = 1;
  });
}

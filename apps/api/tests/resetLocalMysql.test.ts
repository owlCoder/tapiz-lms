import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCAL_MARKER, type LocalMysqlTarget } from "../scripts/modernization/localMysqlTarget";
import { resetVerifiedLocalTarget } from "../scripts/modernization/resetLocalMysql";

function fake(tables: string[], marker = LOCAL_MARKER) {
  const writes: string[] = [];
  const target: LocalMysqlTarget = { run: async sql => { writes.push(sql); return ""; }, rows: async sql => sql.includes("information_schema") ? tables.map(name => ({ name })) : [{ id: 1, marker, state: "verified" }] };
  return { target, writes };
}

test("local reset refuses unknown or unmarked contents before any destructive query", async () => {
  for (const tables of [["score_cells"], ["_tapiz_local_migration", "unrelated"]]) {
    const { target, writes } = fake(tables);
    await assert.rejects(resetVerifiedLocalTarget(target), /unknown\/unmarked/);
    assert.deepEqual(writes, []);
  }
  const { target, writes } = fake(["_tapiz_local_migration"], "another-project");
  await assert.rejects(resetVerifiedLocalTarget(target), /marker mismatch/);
  assert.deepEqual(writes, []);
});

test("local reset uses child-first explicit tables and never disables foreign keys", async () => {
  const { target, writes } = fake(["_tapiz_local_migration", "score_cells", "score_rows"]);
  await resetVerifiedLocalTarget(target);
  assert.equal(writes.length, 1);
  assert.ok(writes[0].indexOf("`score_cells`") < writes[0].indexOf("`score_rows`"));
  assert.doesNotMatch(writes[0], /DATABASE|FOREIGN_KEY_CHECKS|TRUNCATE/);
  assert.ok(writes[0].endsWith("DROP TABLE IF EXISTS `_tapiz_local_migration`;"));
});

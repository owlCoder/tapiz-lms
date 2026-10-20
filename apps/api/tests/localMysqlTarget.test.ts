import assert from "node:assert/strict";
import { test } from "node:test";
import { assertEmptyTarget, validateLocalContainer } from "../scripts/modernization/localMysqlTarget";

function fixture() {
  return {
    Id: "a".repeat(64), State: { Running: true },
    Config: { Image: "mysql@sha256:" + "b".repeat(64), Env: ["MYSQL_DATABASE=tapiz_local", "MYSQL_USER=tapiz_local"], Labels: { "com.docker.compose.project": "tapiz-mysql-local", "com.docker.compose.service": "mysql" } },
    NetworkSettings: { Networks: { "tapiz-mysql-local_internal": {} } },
  };
}

test("local target rejects wrong projects, services, databases and external networks", () => {
  assert.equal(validateLocalContainer(fixture()), "a".repeat(64));
  const project = fixture(); project.Config.Labels["com.docker.compose.project"] = "production";
  const database = fixture(); database.Config.Env = ["MYSQL_DATABASE=production", "MYSQL_USER=tapiz_local"];
  const service = fixture(); service.Config.Labels["com.docker.compose.service"] = "source";
  const network = fixture(); Object.assign(network.NetworkSettings.Networks, { bridge: {} });
  for (const bad of [project, database, service, network]) assert.throws(() => validateLocalContainer(bad));
});

test("local snapshot target must be fully empty", async () => {
  await assertEmptyTarget({ run: async () => "", rows: async () => [{ count: 0 }] });
  await assert.rejects(assertEmptyTarget({ run: async () => "", rows: async () => [{ count: 1 }] }), /not empty/);
});

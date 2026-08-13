import assert from "node:assert/strict";
import test from "node:test";
import { sisSyncContractManifest } from "../src/presentation/contracts/sisSync/sisSyncContracts";

test("sis sync contracts expose admin-only TypeScript operations", () => {
  const operationIds = sisSyncContractManifest.routes.map((route) => route.operationId);
  assert.deepEqual(operationIds, [
    "sisConnectorList", "sisConnectorCreate", "sisConnectorGet", "sisConnectorPatch",
    "sisConnectorDelete", "sisConnectorTest", "sisConnectorPreview", "sisConnectorRun",
    "sisMappingList", "sisMappingUpsert", "sisRunList", "sisRunGet", "sisConflictList",
    "sisConflictResolve",
  ]);
  for (const route of sisSyncContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
    assert.deepEqual(route.security?.roles, ["faculty_manager", "super_admin"]);
  }
});

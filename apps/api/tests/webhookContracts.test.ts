import assert from "node:assert/strict";
import test from "node:test";
import { webhookContractManifest } from "../src/Presentation/contracts/webhook/webhookContracts";

test("webhook contracts cover endpoint, subscription and delivery workflows", () => {
  const operationIds = webhookContractManifest.routes.map((route) => route.operationId);
  assert.deepEqual(operationIds, [
    "webhookEndpointList", "webhookEndpointCreate", "webhookEndpointGet", "webhookEndpointPatch",
    "webhookEndpointDelete", "webhookRotateSecret", "webhookTest", "webhookSubscriptionsPut",
    "webhookDeliveryList", "webhookDeliveryRetry",
  ]);
  for (const route of webhookContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
    assert.deepEqual(route.security?.roles, ["faculty_manager", "super_admin"]);
  }
});

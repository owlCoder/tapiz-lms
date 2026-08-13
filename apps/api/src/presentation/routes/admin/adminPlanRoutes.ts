import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import type { IPlanDefinitionService } from "../../../Domain/services/plan/IPlanDefinitionService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  planAdminContractManifest, planAdminCreateContract, planAdminGetContract,
  planAdminListContract, planAdminUpdateContract,
} from "../../contracts/plan/planAdminContracts";
import { respond } from "../../contracts/respond";

export function createAdminPlanRouter(planDefinitionService: IPlanDefinitionService): Hono {
  const r = new Hono();

  mountContractRouter(r, planAdminContractManifest, {
    planAdminList: async (c) => {
      const result = await planDefinitionService.listPlans();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, planAdminListContract, 200, result.value);
    },

    planAdminGet: async (c, { params }) => {
      const result = await planDefinitionService.getPlan(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return c.json({ message: "Plan nije pronađen" }, 404);
      return respond(c, planAdminGetContract, 200, result.value);
    },

    planAdminCreate: async (c, { body }) => {
      const result = await planDefinitionService.createPlan(body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, planAdminCreateContract, 201, result.value);
    },

    planAdminUpdate: async (c, { params, body }) => {
      const result = await planDefinitionService.updatePlan(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, planAdminUpdateContract, 200, result.value);
    },
  });

  return r;
}

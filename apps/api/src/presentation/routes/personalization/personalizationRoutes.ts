import { Hono } from "hono";
import type { IPersonalizationService } from "../../../Domain/services/personalization/IPersonalizationService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  getPersonalizationContract,
  personalizationContractManifest,
  updatePersonalizationContract,
} from "../../contracts/personalization/personalizationContracts";

export function createPersonalizationRouter(personalizationService: IPersonalizationService): Hono {
  const r = new Hono();

  mountContractRouter(r, personalizationContractManifest, {
    personalizationGet: async (c) => {
      const { sub, role } = c.get("user");
      const result = await personalizationService.get({ userId: sub, role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getPersonalizationContract, 200, result.value);
    },

    personalizationUpdate: async (c, { body }) => {
      const { sub, role } = c.get("user");
      const result = await personalizationService.update({ userId: sub, role }, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updatePersonalizationContract, 200, result.value);
    },
  });

  return r;
}

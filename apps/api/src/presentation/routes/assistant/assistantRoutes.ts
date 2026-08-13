import { Hono } from "hono";
import type { IAssistantService } from "../../../Domain/services/assistant/IAssistantService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { assistantContractManifest, assistantGetAllContract, assistantUpdateMyInstitutionContract } from "../../contracts/assistant/assistantContracts";
import { respond } from "../../contracts/respond";

export function createAssistantRouter(assistantService: IAssistantService): Hono {
  const r = new Hono();

  mountContractRouter(r, assistantContractManifest, {
    assistantGetAll: async (c) => {
      const result = await assistantService.getAll();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, assistantGetAllContract, 200, result.value);
    },

    assistantUpdateMyInstitution: async (c, { body }) => {
      const data = {
        universityId: body.universityId ?? null,
        facultyId: body.facultyId ?? null,
        departmentId: body.departmentId ?? null,
        chairId: body.chairId ?? null,
      };
      const result = await assistantService.updateInstitution(c.get("user").sub, data);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, assistantUpdateMyInstitutionContract, 200, { message: "Institucionalna veza ažurirana" });
    },
  });

  return r;
}

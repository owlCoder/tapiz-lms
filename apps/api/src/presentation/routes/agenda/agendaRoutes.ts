import { Hono } from "hono";
import type { IAgendaService } from "../../../Domain/services/agenda/IAgendaService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { agendaContractManifest, agendaMyContract } from "../../contracts/agenda/agendaContracts";

export function createAgendaRouter(service: IAgendaService): Hono {
  const router = new Hono();
  mountContractRouter(router, agendaContractManifest, {
    agendaMy: async (c, { query }) => {
      const result = await service.getMyAgenda(c.get("user").sub, { start: query.start ? new Date(query.start) : undefined, end: query.end ? new Date(query.end) : undefined });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, agendaMyContract, 200, result.value);
    },
  });
  return router;
}

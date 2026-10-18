import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { agendaSchema } from "./agendaResponses";

const agendaQuerySchema = z.object({ start: z.string().datetime({ offset: true }).optional(), end: z.string().datetime({ offset: true }).optional() });
export const agendaMyContract = defineContract({
  operationId: "agendaMy", tags: ["agenda"], method: "get", path: "/my",
  security: { type: "bearer", roles: ["student"] }, requiredFeatures: [], clientTargets: ["typescript", "android"],
  request: { query: agendaQuerySchema }, responses: withErrors({ 200: { json: agendaSchema } }, [400, 401, 403, 500]),
});
export const agendaContractManifest = defineContractRouter({ prefix: "/agenda", routes: [agendaMyContract] });

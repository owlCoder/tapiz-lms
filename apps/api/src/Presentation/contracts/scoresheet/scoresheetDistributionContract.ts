import { defineContract } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { columnIdOptionalQuerySchema, sheetIdParamSchema } from "../../schemas/scoresheet/scoreSheetSchemas";
import { scoreDistributionSchema } from "./scoreSheetResponses";

export const scoreSheetDistributionContract = defineContract({
  operationId: "scoreSheetDistribution",
  tags: ["scoresheet"],
  method: "get",
  path: "/:id/distribution",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["analytics"],
  clientTargets: ["typescript"],
  request: { params: sheetIdParamSchema, query: columnIdOptionalQuerySchema },
  responses: {
    200: { json: scoreDistributionSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

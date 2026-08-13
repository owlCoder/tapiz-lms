import { defineContract } from "../defineContract";
import { withErrors } from "../envelopes";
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
  responses: withErrors({
    200: { json: scoreDistributionSchema },
  }, [400, 401, 403, 404, 500]),
});

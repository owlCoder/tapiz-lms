import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  addTeamMemberSchema,
  addTeamMembersBulkSchema,
  createTeamSchema,
  randomizeTeamsSchema,
  updateTeamSchema,
  teamIdParamSchema,
  teamMemberParamSchema,
  teamSubjectIdParamSchema,
} from "../../schemas/team/teamSchemas";
import { myTeamResultSchema, teamAddMembersBulkResultSchema, teamListSchema, teamOkResultSchema, teamSchema } from "./teamResponses";

export const teamListContract = defineContract({
  operationId: "teamList",
  tags: ["teams"],
  method: "get",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: teamSubjectIdParamSchema },
  responses: withErrors({
    200: { json: teamListSchema },
  }, [400, 401, 403, 500]),
});

export const teamCreateContract = defineContract({
  operationId: "teamCreate",
  tags: ["teams"],
  method: "post",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createTeamSchema, contentType: "application/json", params: teamSubjectIdParamSchema },
  responses: withErrors({
    201: { json: teamSchema },
  }, [400, 401, 403, 500]),
});

export const teamRandomizeContract = defineContract({
  operationId: "teamRandomize",
  tags: ["teams"],
  method: "post",
  path: "/subjects/:subjectId/randomize",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: randomizeTeamsSchema, contentType: "application/json", params: teamSubjectIdParamSchema },
  responses: withErrors({
    201: { json: teamListSchema },
  }, [400, 401, 403, 500]),
});

export const teamMyTeamContract = defineContract({
  operationId: "teamMyTeam",
  tags: ["teams"],
  method: "get",
  path: "/subjects/:subjectId/my",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: teamSubjectIdParamSchema },
  responses: withErrors({
    200: { json: myTeamResultSchema },
  }, [400, 401, 403, 500]),
});

export const teamRenameContract = defineContract({
  operationId: "teamRename",
  tags: ["teams"],
  method: "patch",
  path: "/:teamId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateTeamSchema, contentType: "application/json", params: teamIdParamSchema },
  responses: withErrors({
    200: { json: teamSchema },
  }, [400, 401, 403, 404, 500]),
});

export const teamDeleteContract = defineContract({
  operationId: "teamDelete",
  tags: ["teams"],
  method: "delete",
  path: "/:teamId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: teamIdParamSchema },
  responses: withErrors({
    200: { json: teamOkResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const teamAddMemberContract = defineContract({
  operationId: "teamAddMember",
  tags: ["teams"],
  method: "post",
  path: "/:teamId/members",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: addTeamMemberSchema, contentType: "application/json", params: teamIdParamSchema },
  responses: withErrors({
    200: { json: teamSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const teamAddMembersBulkContract = defineContract({
  operationId: "teamAddMembersBulk",
  tags: ["teams"],
  method: "post",
  path: "/:teamId/members/bulk",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: addTeamMembersBulkSchema, contentType: "application/json", params: teamIdParamSchema },
  responses: withErrors({
    200: { json: teamAddMembersBulkResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const teamRemoveMemberContract = defineContract({
  operationId: "teamRemoveMember",
  tags: ["teams"],
  method: "delete",
  path: "/:teamId/members/:studentId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: teamMemberParamSchema },
  responses: withErrors({
    200: { json: teamSchema },
  }, [400, 401, 403, 404, 500]),
});

export const teamContractManifest = defineContractRouter({
  prefix: "/teams",
  routes: [
    teamListContract,
    teamCreateContract,
    teamRandomizeContract,
    teamMyTeamContract,
    teamRenameContract,
    teamDeleteContract,
    teamAddMemberContract,
    teamAddMembersBulkContract,
    teamRemoveMemberContract,
  ],
});

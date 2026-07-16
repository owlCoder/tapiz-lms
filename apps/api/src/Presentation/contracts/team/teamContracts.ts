import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  addTeamMemberSchema,
  addTeamMembersBulkSchema,
  createTeamSchema,
  randomizeTeamsSchema,
  updateTeamSchema,
  teamIdParamSchema,
  teamMemberParamSchema,
  teamSubjectIdParamSchema,
} from "../../schemas/teamSchemas";
import { myTeamResultSchema, teamAddMembersBulkResultSchema, teamListSchema, teamOkResultSchema, teamSchema } from "./teamResponses";

export const teamListContract = defineContract({
  operationId: "teamList",
  tags: ["teams"],
  method: "get",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: teamSubjectIdParamSchema },
  responses: {
    200: { json: teamListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const teamCreateContract = defineContract({
  operationId: "teamCreate",
  tags: ["teams"],
  method: "post",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createTeamSchema, contentType: "application/json", params: teamSubjectIdParamSchema },
  responses: {
    201: { json: teamSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    201: { json: teamListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const teamMyTeamContract = defineContract({
  operationId: "teamMyTeam",
  tags: ["teams"],
  method: "get",
  path: "/subjects/:subjectId/my",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: teamSubjectIdParamSchema },
  responses: {
    200: { json: myTeamResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const teamRenameContract = defineContract({
  operationId: "teamRename",
  tags: ["teams"],
  method: "patch",
  path: "/:teamId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateTeamSchema, contentType: "application/json", params: teamIdParamSchema },
  responses: {
    200: { json: teamSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const teamDeleteContract = defineContract({
  operationId: "teamDelete",
  tags: ["teams"],
  method: "delete",
  path: "/:teamId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: teamIdParamSchema },
  responses: {
    200: { json: teamOkResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: teamSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const teamAddMembersBulkContract = defineContract({
  operationId: "teamAddMembersBulk",
  tags: ["teams"],
  method: "post",
  path: "/:teamId/members/bulk",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: addTeamMembersBulkSchema, contentType: "application/json", params: teamIdParamSchema },
  responses: {
    200: { json: teamAddMembersBulkResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const teamRemoveMemberContract = defineContract({
  operationId: "teamRemoveMember",
  tags: ["teams"],
  method: "delete",
  path: "/:teamId/members/:studentId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: teamMemberParamSchema },
  responses: {
    200: { json: teamSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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

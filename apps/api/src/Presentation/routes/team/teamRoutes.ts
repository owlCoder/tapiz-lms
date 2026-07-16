import { Hono } from "hono";
import type { ITeamService } from "../../../Domain/services/team/ITeamService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  teamAddMemberContract,
  teamContractManifest,
  teamCreateContract,
  teamDeleteContract,
  teamListContract,
  teamMyTeamContract,
  teamRandomizeContract,
  teamRemoveMemberContract,
  teamRenameContract,
} from "../../contracts/team/teamContracts";
import { respond } from "../../contracts/respond";

export function createTeamRouter(teamService: ITeamService): Hono {
  const r = new Hono();

  mountContractRouter(r, teamContractManifest, {
    teamList: async (c, { params }) => {
      const result = await teamService.list(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, teamListContract, 200, result.value);
    },

    teamCreate: async (c, { params, body }) => {
      const result = await teamService.create(c.get("user").sub, params.subjectId, body.name);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, teamCreateContract, 201, result.value);
    },

    teamRandomize: async (c, { params, body }) => {
      const result = await teamService.randomize(c.get("user").sub, params.subjectId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, teamRandomizeContract, 201, result.value);
    },

    teamMyTeam: async (c, { params }) => {
      const result = await teamService.myTeam(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, teamMyTeamContract, 200, result.value);
    },

    teamRename: async (c, { params, body }) => {
      const result = await teamService.rename(c.get("user").sub, params.teamId, body.name);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, teamRenameContract, 200, result.value);
    },

    teamDelete: async (c, { params }) => {
      const result = await teamService.delete(c.get("user").sub, params.teamId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, teamDeleteContract, 200, { ok: true });
    },

    teamAddMember: async (c, { params, body }) => {
      const result = await teamService.addMember(c.get("user").sub, params.teamId, body.studentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, teamAddMemberContract, 200, result.value);
    },

    teamRemoveMember: async (c, { params }) => {
      const result = await teamService.removeMember(c.get("user").sub, params.teamId, params.studentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, teamRemoveMemberContract, 200, result.value);
    },
  });

  return r;
}

import { Hono } from "hono";
import type { ISisSyncService, SisUserScope } from "../../../Domain/services/sisSync/ISisSyncService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import {
  sisConflictListContract, sisConflictResolveContract, sisConnectorCreateContract, sisConnectorDeleteContract, sisConnectorGetContract, sisConnectorListContract, sisConnectorPatchContract, sisConnectorPreviewContract, sisConnectorRunContract, sisConnectorTestContract, sisMappingListContract, sisMappingUpsertContract, sisRunGetContract, sisRunListContract, sisSyncContractManifest,
} from "../../contracts/sisSync/sisSyncContracts";

function scopeFor(user: { role: string; facultyId: number | null; universityId: number | null }, requested?: number): SisUserScope {
  return { role: user.role, facultyId: user.role === "faculty_manager" ? user.facultyId : requested ?? null, universityId: user.universityId };
}

export function createSisSyncRouter(service: ISisSyncService): Hono {
  const r = new Hono();
  mountContractRouter(r, sisSyncContractManifest, {
    sisConnectorList: async (c, { query }) => {
      const result = await service.listConnectors(scopeFor(c.get("user"), query.facultyId));
      return result.ok ? respond(c, sisConnectorListContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisConnectorCreate: async (c, { body }) => {
      const user = c.get("user");
      const result = await service.createConnector(user.sub, scopeFor(user, body.facultyId), body);
      return result.ok ? respond(c, sisConnectorCreateContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisConnectorGet: async (c, { params, query }) => {
      const result = await service.getConnector(scopeFor(c.get("user"), query.facultyId), params.id);
      return result.ok ? respond(c, sisConnectorGetContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisConnectorPatch: async (c, { params, query, body }) => {
      const user = c.get("user");
      const result = await service.updateConnector(user.sub, scopeFor(user, query.facultyId), params.id, body);
      return result.ok ? respond(c, sisConnectorPatchContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisConnectorDelete: async (c, { params, query }) => {
      const result = await service.deleteConnector(scopeFor(c.get("user"), query.facultyId), params.id);
      return result.ok ? respond(c, sisConnectorDeleteContract, 200, { deleted: true }) : sendError(c, result.error, result.statusCode);
    },
    sisConnectorTest: async (c, { params, query, body }) => {
      const result = await service.testConnection(scopeFor(c.get("user"), query.facultyId), params.id, body);
      return result.ok ? respond(c, sisConnectorTestContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisConnectorPreview: async (c, { params, query, body }) => {
      const result = await service.preview(scopeFor(c.get("user"), query.facultyId), params.id, body);
      return result.ok ? respond(c, sisConnectorPreviewContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisConnectorRun: async (c, { params, query, body }) => {
      const user = c.get("user");
      const result = await service.run(user.sub, scopeFor(user, query.facultyId), params.id, body);
      return result.ok ? respond(c, sisConnectorRunContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisMappingList: async (c, { params, query }) => {
      const result = await service.listMappings(scopeFor(c.get("user"), query.facultyId), params.id);
      return result.ok ? respond(c, sisMappingListContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisMappingUpsert: async (c, { params, query, body }) => {
      const result = await service.upsertMapping(scopeFor(c.get("user"), query.facultyId), params.id, body);
      return result.ok ? respond(c, sisMappingUpsertContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisRunList: async (c, { params, query }) => {
      const result = await service.listRuns(scopeFor(c.get("user"), query.facultyId), params.id);
      return result.ok ? respond(c, sisRunListContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisRunGet: async (c, { params, query }) => {
      const result = await service.getRun(scopeFor(c.get("user"), query.facultyId), params.id, params.runId);
      return result.ok ? respond(c, sisRunGetContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisConflictList: async (c, { params, query }) => {
      const result = await service.listConflicts(scopeFor(c.get("user"), query.facultyId), params.id, query.status);
      return result.ok ? respond(c, sisConflictListContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    sisConflictResolve: async (c, { params, query, body }) => {
      const user = c.get("user");
      const result = await service.resolveConflict(user.sub, scopeFor(user, query.facultyId), params.id, params.conflictId, body.status);
      return result.ok ? respond(c, sisConflictResolveContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
  });
  return r;
}

import { Hono, type Context } from "hono";
import type { IStorageAdminService } from "../../../Domain/services/storage/IStorageAdminService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  storageAdminContractManifest, storageAuditContract, storageFileTypeDeleteContract, storageFileTypeListContract,
  storageFileTypeSetContract, storageLimitsSetContract, storageQuotaDeleteContract, storageQuotaListContract,
  storageQuotaSetContract, storageStatisticsContract, storageUsageContract,
} from "../../contracts/storageAdmin/storageAdminContracts";

const actorOf = (c: Context) => `admin:${c.get("user").sub}`;

export function createStorageAdminRouter(storageAdminService: IStorageAdminService): Hono {
  const r = new Hono();

  mountContractRouter(r, storageAdminContractManifest, {
    storageAdminListQuotas: async (c, { query }) => {
      const result = await storageAdminService.listQuotas(query.scopePrefix);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageQuotaListContract, 200, result.value);
    },
    storageAdminSetQuota: async (c, { body }) => {
      const result = await storageAdminService.setQuota(body.scope, body.limitBytes, body.softThresholdPct, actorOf(c));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageQuotaSetContract, 200, result.value);
    },
    storageAdminDeleteQuota: async (c, { query }) => {
      const result = await storageAdminService.deleteQuota(query.scope, actorOf(c));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageQuotaDeleteContract, 200, { success: true });
    },
    storageAdminListFileTypes: async (c) => {
      const result = await storageAdminService.listFileTypePolicies();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageFileTypeListContract, 200, result.value);
    },
    storageAdminSetFileTypes: async (c, { body }) => {
      const result = await storageAdminService.setFileTypePolicy(body.scope, body.allowedExt, body.allowedMime, actorOf(c));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageFileTypeSetContract, 200, result.value);
    },
    storageAdminDeleteFileTypes: async (c, { query }) => {
      const result = await storageAdminService.deleteFileTypePolicy(query.scope, actorOf(c));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageFileTypeDeleteContract, 200, { success: true });
    },
    storageAdminStatistics: async (c) => {
      const result = await storageAdminService.statistics();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageStatisticsContract, 200, result.value);
    },
    storageAdminAudit: async (c, { query }) => {
      const result = await storageAdminService.searchAudit(query);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageAuditContract, 200, result.value);
    },
    storageAdminUsage: async (c) => {
      const result = await storageAdminService.bucketUsage();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageUsageContract, 200, result.value);
    },
    storageAdminSetLimits: async (c, { body }) => {
      const result = await storageAdminService.setLimits(body, actorOf(c));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageLimitsSetContract, 200, result.value);
    },
  });

  return r;
}

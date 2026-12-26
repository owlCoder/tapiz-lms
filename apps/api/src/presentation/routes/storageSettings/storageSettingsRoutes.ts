import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IStorageSettingsService } from "../../../Domain/services/storageSettings/IStorageSettingsService";
import type { InstitutionBoundType } from "../../../Domain/models/InstitutionBoundType";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  storageSettingsContractManifest,
  storageSettingsCurrentContract,
  storageSettingsEnableByosContract,
  storageSettingsDisableByosContract,
} from "../../contracts/storageSettings/storageSettingsContracts";
import { respond } from "../../contracts/respond";

/** Faculty binding takes priority over university (mirrors licenseRoutes.ts's binding resolution). */
function boundContextOf(user: { facultyId?: number | null; universityId?: number | null }): { boundType: InstitutionBoundType; boundId: number } | null {
  if (user.facultyId) return { boundType: "faculty", boundId: user.facultyId };
  if (user.universityId) return { boundType: "university", boundId: user.universityId };
  return null;
}

export function createStorageSettingsRouter(storageSettingsService: IStorageSettingsService): Hono {
  const r = new Hono();

  mountContractRouter(r, storageSettingsContractManifest, {
    storageSettingsCurrent: async (c) => {
      const user = c.get("user");
      const bound = boundContextOf(user);
      if (!bound) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);

      const result = await storageSettingsService.getStatus(bound.boundType, bound.boundId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageSettingsCurrentContract, 200, result.value);
    },

    storageSettingsEnableByos: async (c, { body }) => {
      const user = c.get("user");
      const bound = boundContextOf(user);
      if (!bound) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);

      const result = await storageSettingsService.enableByosStorage(bound.boundType, bound.boundId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageSettingsEnableByosContract, 200, result.value);
    },

    storageSettingsDisableByos: async (c) => {
      const user = c.get("user");
      const bound = boundContextOf(user);
      if (!bound) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);

      const result = await storageSettingsService.disableByosStorage(bound.boundType, bound.boundId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, storageSettingsDisableByosContract, 200, result.value);
    },
  });

  return r;
}

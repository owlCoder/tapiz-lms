import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import { strongestSnapshot } from "../../../Infrastructure/cache/licenseCache";
import { withEarlyRenewal } from "../../../Application/services/license/earlyRenewal";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { licenseActivateContract, licenseContractManifest, licenseCurrentContract } from "../../contracts/license/licenseContracts";
import { respond } from "../../contracts/respond";

export function createLicenseRouter(licenseService: ILicenseService): Hono {
  const r = new Hono();

  mountContractRouter(r, licenseContractManifest, {
    licenseCurrent: async (c) => {
      const user = c.get("user");
      if (!user.facultyId && !user.universityId) {
        return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      }

      const facultyResult = user.facultyId
        ? await licenseService.getOrSyncCurrentForBinding("faculty", user.facultyId)
        : null;
      if (facultyResult && !facultyResult.ok) {
        return sendError(c, facultyResult.error, facultyResult.statusCode);
      }

      const universityResult = user.universityId
        ? await licenseService.getOrSyncCurrentForBinding("university", user.universityId)
        : null;
      if (universityResult && !universityResult.ok) {
        return sendError(c, universityResult.error, universityResult.statusCode);
      }

      const snapshot = withEarlyRenewal(strongestSnapshot([facultyResult?.value, universityResult?.value]));
      if (user.role !== "faculty_manager" || !snapshot.licenseId) {
        return respond(c, licenseCurrentContract, 200, snapshot);
      }

      const currentLicense = await licenseService.getLicense(snapshot.licenseId);
      if (!currentLicense.ok) {
        return respond(c, licenseCurrentContract, 200, snapshot);
      }

      return respond(c, licenseCurrentContract, 200, {
        ...snapshot,
        activationId: snapshot.licenseId,
        licenseKey: currentLicense.value.key,
      });
    },

    licenseActivate: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await licenseService.activateLicense({ key: body.key, boundType: "faculty", boundId: user.facultyId }, user.sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseActivateContract, 200, result.value);
    },
  });

  return r;
}

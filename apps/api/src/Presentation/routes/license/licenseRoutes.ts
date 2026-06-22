import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { parseBody } from "../../middleware/validate";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import { strongestSnapshot } from "../../../Infrastructure/cache/licenseCache";
import { fmActivateLicenseSchema } from "../../schemas/licenseSchemas";

export function createLicenseRouter(licenseService: ILicenseService): Hono {
  const r = new Hono();
  r.use("*", authenticate);

  r.get("/current", async (c) => {
    const user = c.get("user");
    if (!user.facultyId && !user.universityId) {
      return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    }

    const facultyResult = user.facultyId
      ? await licenseService.getCurrentForBinding("faculty", user.facultyId)
      : null;
    if (facultyResult && !facultyResult.ok) {
      return sendError(c, facultyResult.error, facultyResult.statusCode);
    }

    const universityResult = user.universityId
      ? await licenseService.getCurrentForBinding("university", user.universityId)
      : null;
    if (universityResult && !universityResult.ok) {
      return sendError(c, universityResult.error, universityResult.statusCode);
    }

    const snapshot = strongestSnapshot([facultyResult?.value, universityResult?.value]);
    if (user.role !== "faculty_manager" || !snapshot.licenseId) {
      return c.json(snapshot);
    }

    const currentLicense = await licenseService.getLicense(snapshot.licenseId);
    if (!currentLicense.ok) {
      return c.json(snapshot);
    }

    return c.json({
      ...snapshot,
      activationId: snapshot.licenseId,
      licenseKey: currentLicense.value.key,
    });
  });

  r.post("/activate", authorize("faculty_manager"), async (c) => {
    const user = c.get("user");
    if (!user.facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const body = await parseBody(c, fmActivateLicenseSchema);
    const result = await licenseService.activateLicense({ key: body.key, boundType: "faculty", boundId: user.facultyId }, user.sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}

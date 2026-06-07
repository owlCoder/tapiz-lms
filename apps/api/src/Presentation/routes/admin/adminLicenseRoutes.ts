import { timingSafeEqual } from "crypto";
import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import { sendError } from "../../middleware/errorHandler";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import { activateLicenseSchema, extendLicenseSchema, issueLicenseSchema, licenseIdParamSchema, licenseListQuerySchema, revokeLicenseSchema, sendLicenseSchema } from "../../schemas/licenseSchemas";

export function createAdminLicenseRouter(licenseService: ILicenseService): Hono {
  const r = new Hono();

  r.post("/expire-due", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const result = await licenseService.expireDueLicenses();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ expired: result.value.length, licenses: result.value });
  });

  r.use("*", authenticate);
  r.use("*", authorize("super_admin"));

  r.get("/", async (c) => {
    const query = parseQuery(c, licenseListQuerySchema);
    const result = await licenseService.listLicenses(query);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", async (c) => {
    const body = await parseBody(c, issueLicenseSchema);
    const result = await licenseService.issueLicense(body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.get("/:id", async (c) => {
    const { id } = parseParams(c, licenseIdParamSchema);
    const result = await licenseService.getLicense(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/send", async (c) => {
    const { id } = parseParams(c, licenseIdParamSchema);
    const body = await parseBody(c, sendLicenseSchema);
    const result = await licenseService.sendLicense(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/activate", async (c) => {
    const body = await parseBody(c, activateLicenseSchema);
    const result = await licenseService.adminActivateLicense(body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/revoke", async (c) => {
    const { id } = parseParams(c, licenseIdParamSchema);
    const body = await parseBody(c, revokeLicenseSchema);
    const result = await licenseService.revokeLicense(id, body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/deactivate", async (c) => {
    const { id } = parseParams(c, licenseIdParamSchema);
    const result = await licenseService.deactivateLicense(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/reactivate", async (c) => {
    const { id } = parseParams(c, licenseIdParamSchema);
    const result = await licenseService.reactivateLicense(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/extend", async (c) => {
    const { id } = parseParams(c, licenseIdParamSchema);
    const body = await parseBody(c, extendLicenseSchema);
    const result = await licenseService.extendLicense(id, body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/upgrade", async (c) => {
    const { id } = parseParams(c, licenseIdParamSchema);
    const body = await parseBody(c, issueLicenseSchema);
    const result = await licenseService.upgradeLicense(id, body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  return r;
}

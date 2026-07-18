import { timingSafeEqual } from "crypto";
import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  licenseAdminActivateContract, licenseAdminContractManifest, licenseAdminDeactivateContract,
  licenseAdminDeleteContract, licenseAdminExtendContract, licenseAdminGetContract, licenseAdminIssueContract,
  licenseAdminListContract, licenseAdminReactivateContract, licenseAdminRevokeContract, licenseAdminSendContract,
  licenseAdminUpgradeContract,
} from "../../contracts/license/licenseAdminContracts";
import { respond } from "../../contracts/respond";

export function createAdminLicenseRouter(licenseService: ILicenseService): Hono {
  const r = new Hono();

  // CRON_SECRET-bearer secured (timing-safe compare), not user-JWT — can't be expressed by any
  // `ContractSecurity` variant, so it stays directly registered outside the contract manifest
  // (same precedent as `oauthToken`'s Basic-or-body-secret check).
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

  // Same CRON_SECRET-bearer precedent as `/expire-due` above — a scheduled job (not a user),
  // no `ContractSecurity` variant fits, so this stays outside the contract manifest too.
  r.post("/send-expiry-reminders", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const result = await licenseService.sendExpiryReminders(30);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ sent: result.value });
  });

  mountContractRouter(r, licenseAdminContractManifest, {
    licenseAdminList: async (c, { query }) => {
      const result = await licenseService.listLicenses(query);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminListContract, 200, result.value);
    },

    licenseAdminIssue: async (c, { body }) => {
      const result = await licenseService.issueLicense(body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminIssueContract, 201, result.value);
    },

    licenseAdminActivate: async (c, { body }) => {
      const result = await licenseService.adminActivateLicense(body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminActivateContract, 200, result.value);
    },

    licenseAdminGet: async (c, { params }) => {
      const result = await licenseService.getLicense(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminGetContract, 200, result.value);
    },

    licenseAdminSend: async (c, { params, body }) => {
      const result = await licenseService.sendLicense(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminSendContract, 200, result.value);
    },

    licenseAdminRevoke: async (c, { params, body }) => {
      const result = await licenseService.revokeLicense(params.id, body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminRevokeContract, 200, result.value);
    },

    licenseAdminDeactivate: async (c, { params }) => {
      const result = await licenseService.deactivateLicense(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminDeactivateContract, 200, result.value);
    },

    licenseAdminReactivate: async (c, { params }) => {
      const result = await licenseService.reactivateLicense(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminReactivateContract, 200, result.value);
    },

    licenseAdminExtend: async (c, { params, body }) => {
      const result = await licenseService.extendLicense(params.id, body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminExtendContract, 200, result.value);
    },

    licenseAdminUpgrade: async (c, { params, body }) => {
      const result = await licenseService.upgradeLicense(params.id, body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminUpgradeContract, 201, result.value);
    },

    licenseAdminDelete: async (c, { params }) => {
      const result = await licenseService.deleteLicense(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, licenseAdminDeleteContract, 204, undefined);
    },
  });

  return r;
}

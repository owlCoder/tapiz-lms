import { z } from "zod";
import { LICENSE_STATUSES } from "../../../Domain/models/License";
import { PLAN_TYPES } from "../../../Domain/types";

export const licenseIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

export const licenseListQuerySchema = z.object({
  status: z.enum(LICENSE_STATUSES).optional(),
  plan: z.enum(PLAN_TYPES).optional(),
  isTrial: z.coerce.boolean().optional(),
  search: z.string().trim().min(1).max(120).optional(),
});

export const issueLicenseSchema = z.object({
  plan: z.enum(PLAN_TYPES),
  durationDays: z.number().int().positive().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  maxSubjects: z.number().int().positive().nullable().optional(),
  maxStorageBytes: z.number().int().positive().nullable().optional(),
  issuedToEmail: z.string().email().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  discountNote: z.string().max(500).nullable().optional(),
  isTrial: z.boolean().optional(),
  trialDays: z.number().int().positive().max(60).nullable().optional(),
  supersedesLicenseId: z.number().int().positive().nullable().optional(),
  sendEmail: z.boolean().optional(),
});

export const activateLicenseSchema = z.object({
  key: z.string().trim().min(1).max(32),
  boundType: z.enum(["faculty", "university"]),
  boundId: z.number().int().positive(),
});

export const fmActivateLicenseSchema = z.object({
  key: z.string().trim().min(1).max(32),
});

export const revokeLicenseSchema = z.object({ reason: z.string().max(500).nullable().optional() });

export const extendLicenseSchema = z.object({
  expiresAt: z.string().datetime().nullable().optional(),
  addDays: z.number().int().positive().nullable().optional(),
}).refine((v) => Boolean(v.expiresAt || v.addDays), { message: "expiresAt ili addDays je obavezan" });

export const sendLicenseSchema = z.object({ to: z.string().email().nullable().optional() });

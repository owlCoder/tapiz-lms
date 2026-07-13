import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { FEATURE_KEYS } from "../../../Domain/types";
import { planDefinitionListSchema, planDefinitionSchema } from "./planAdminResponses";

const planIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

const featuresSchema = z.array(z.string()).refine(
  (arr) => arr.every((f) => f === "*" || (FEATURE_KEYS as readonly string[]).includes(f)),
  { message: "Neispravni feature ključevi" },
);

const updatePlanBodySchema = z.object({
  label: z.string().min(1).max(64).optional(),
  features: featuresSchema.optional(),
  maxSubjects: z.number().int().positive().nullable().optional(),
  maxStorageBytes: z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const createPlanBodySchema = z.object({
  name: z.string().min(1).max(32).regex(/^[a-z0-9_]+$/, "Naziv može da sadrži samo mala slova, brojeve i _"),
  label: z.string().min(1).max(64),
  features: featuresSchema,
  maxSubjects: z.number().int().positive().nullable().optional(),
  maxStorageBytes: z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const planAdminSecurity = { type: "bearer" as const, roles: ["super_admin" as const] };

export const planAdminListContract = defineContract({
  operationId: "planAdminList",
  tags: ["plan-admin"],
  method: "get",
  path: "/",
  security: planAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: planDefinitionListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** Kept as a plain `{ message }` 404 body — not `errorEnvelopeSchema` — mirroring the legacy `c.json({ message: ... }, 404)`. */
export const planAdminGetContract = defineContract({
  operationId: "planAdminGet",
  tags: ["plan-admin"],
  method: "get",
  path: "/:id",
  security: planAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: planIdParamSchema },
  responses: {
    200: { json: planDefinitionSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: z.object({ message: z.string() }) },
    500: { json: errorEnvelopeSchema },
  },
});

export const planAdminCreateContract = defineContract({
  operationId: "planAdminCreate",
  tags: ["plan-admin"],
  method: "post",
  path: "/",
  security: planAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createPlanBodySchema, contentType: "application/json" },
  responses: {
    201: { json: planDefinitionSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const planAdminUpdateContract = defineContract({
  operationId: "planAdminUpdate",
  tags: ["plan-admin"],
  method: "put",
  path: "/:id",
  security: planAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: planIdParamSchema, body: updatePlanBodySchema, contentType: "application/json" },
  responses: {
    200: { json: planDefinitionSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const planAdminContractManifest = defineContractRouter({
  prefix: "/admin/plans",
  routes: [
    planAdminListContract,
    planAdminGetContract,
    planAdminCreateContract,
    planAdminUpdateContract,
  ],
});

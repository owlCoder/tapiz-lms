import { z } from "zod";
import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { parseBody, parseParams } from "../../middleware/validate";
import { sendError } from "../../middleware/errorHandler";
import { FEATURE_KEYS } from "../../../Domain/types";
import type { IPlanDefinitionService } from "../../../Domain/services/plan/IPlanDefinitionService";

const planIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

const updatePlanSchema = z.object({
  label:       z.string().min(1).max(64).optional(),
  features:    z.array(z.string()).refine(
    (arr) => arr.every((f) => f === "*" || (FEATURE_KEYS as readonly string[]).includes(f)),
    { message: "Neispravni feature ključevi" },
  ).optional(),
  maxSubjects: z.number().int().positive().nullable().optional(),
  sortOrder:   z.number().int().min(0).optional(),
});

const createPlanSchema = z.object({
  name:        z.string().min(1).max(32).regex(/^[a-z0-9_]+$/, "Naziv može da sadrži samo mala slova, brojeve i _"),
  label:       z.string().min(1).max(64),
  features:    z.array(z.string()).refine(
    (arr) => arr.every((f) => f === "*" || (FEATURE_KEYS as readonly string[]).includes(f)),
    { message: "Neispravni feature ključevi" },
  ),
  maxSubjects: z.number().int().positive().nullable().optional(),
  sortOrder:   z.number().int().min(0).optional(),
});

export function createAdminPlanRouter(planDefinitionService: IPlanDefinitionService): Hono {
  const r = new Hono();

  r.use("*", authenticate);
  r.use("*", authorize("super_admin"));

  r.get("/", async (c) => {
    const result = await planDefinitionService.listPlans();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/:id", async (c) => {
    const { id } = parseParams(c, planIdParamSchema);
    const result = await planDefinitionService.getPlan(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return c.json({ message: "Plan nije pronađen" }, 404);
    return c.json(result.value);
  });

  r.post("/", async (c) => {
    const body = await parseBody(c, createPlanSchema);
    const result = await planDefinitionService.createPlan(body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.put("/:id", async (c) => {
    const { id } = parseParams(c, planIdParamSchema);
    const body = await parseBody(c, updatePlanSchema);
    const result = await planDefinitionService.updatePlan(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}

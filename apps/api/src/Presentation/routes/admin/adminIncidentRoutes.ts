import { Hono } from "hono";
import { db } from "../../../Infrastructure/db/index";
import { incidents, incident_updates } from "../../../Infrastructure/db/schema/status.schema";
import { eq } from "drizzle-orm";
import { parseBody, parseParams } from "../../middleware/validate";
import {
  createIncidentBodySchema,
  createIncidentUpdateBodySchema,
  incidentIdParamSchema,
  updateIdParamSchema,
  updateIncidentBodySchema,
  updateIncidentUpdateBodySchema,
} from "../../schemas/admin/statusSchemas";
import { fetchIncidents } from "../../../Application/services/status/StatusService";

export function createAdminIncidentRouter(): Hono {
  const r = new Hono();

  r.get("/incidents", async (c) => {
    const { incidentRows, updateRows } = await fetchIncidents();
    return c.json(
      incidentRows.map(inc => ({
        id:           inc.id,
        displayId:    `INC-${inc.created_at.getFullYear()}-${String(inc.id).padStart(3, "0")}`,
        title:        inc.title,
        translations: inc.translations ?? {},
        severity:     inc.severity,
        status:       inc.status,
        createdAt:    inc.created_at.toISOString(),
        resolvedAt:   inc.resolved_at?.toISOString() ?? null,
        updates: updateRows
          .filter(u => u.incident_id === inc.id)
          .map(u => ({
            id:           u.id,
            message:      u.message,
            translations: u.translations ?? {},
            createdAt:    u.created_at.toISOString(),
          })),
      }))
    );
  });

  r.post("/incidents", async (c) => {
    const body = await parseBody(c, createIncidentBodySchema);
    const [inc] = await db.insert(incidents).values({
      title:    body.title.trim(),
      severity: (body.severity ?? "minor") as "minor" | "major" | "critical",
      status:   (body.status ?? "investigating") as "investigating" | "identified" | "monitoring" | "resolved",
    }).returning();

    if (body.updates?.length) {
      await db.insert(incident_updates).values(
        body.updates.map(u => ({ incident_id: inc.id, message: u.message }))
      );
    }
    return c.json({ id: inc.id }, 201);
  });

  r.patch("/incidents/:id", async (c) => {
    const { id } = parseParams(c, incidentIdParamSchema);
    const body = await parseBody(c, updateIncidentBodySchema);
    await db.update(incidents).set({
      ...(body.title        !== undefined && { title:       body.title }),
      ...(body.severity     !== undefined && { severity:    body.severity as "minor" | "major" | "critical" }),
      ...(body.status       !== undefined && { status:      body.status as "investigating" | "identified" | "monitoring" | "resolved" }),
      ...(body.resolvedAt   !== undefined && { resolved_at: body.resolvedAt ? new Date(body.resolvedAt) : null }),
      ...(body.translations !== undefined && { translations: body.translations }),
    }).where(eq(incidents.id, id));
    return c.json({ ok: true });
  });

  r.delete("/incidents/:id", async (c) => {
    const { id } = parseParams(c, incidentIdParamSchema);
    await db.delete(incidents).where(eq(incidents.id, id));
    return c.json({ ok: true });
  });

  r.post("/incidents/:id/updates", async (c) => {
    const { id: incidentId } = parseParams(c, incidentIdParamSchema);
    const body = await parseBody(c, createIncidentUpdateBodySchema);
    const [upd] = await db.insert(incident_updates).values({
      incident_id: incidentId,
      message:     body.message.trim(),
    }).returning();
    return c.json({ id: upd.id }, 201);
  });

  r.patch("/updates/:id", async (c) => {
    const { id } = parseParams(c, updateIdParamSchema);
    const body = await parseBody(c, updateIncidentUpdateBodySchema);
    await db.update(incident_updates).set({
      ...(body.message      !== undefined && { message:      body.message }),
      ...(body.translations !== undefined && { translations: body.translations }),
    }).where(eq(incident_updates.id, id));
    return c.json({ ok: true });
  });

  r.delete("/updates/:id", async (c) => {
    const { id } = parseParams(c, updateIdParamSchema);
    await db.delete(incident_updates).where(eq(incident_updates.id, id));
    return c.json({ ok: true });
  });

  return r;
}

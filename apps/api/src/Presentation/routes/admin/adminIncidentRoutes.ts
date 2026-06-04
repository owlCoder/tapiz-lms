import { Hono } from "hono";
import { parseBody, parseParams } from "../../middleware/validate";
import {
  createIncidentBodySchema,
  createIncidentUpdateBodySchema,
  incidentIdParamSchema,
  updateIdParamSchema,
  updateIncidentBodySchema,
  updateIncidentUpdateBodySchema,
} from "../../schemas/admin/statusSchemas";
import {
  fetchIncidents,
  createIncident,
  updateIncident,
  deleteIncident,
  createIncidentUpdate,
  updateIncidentUpdate,
  deleteIncidentUpdate,
} from "../../../Application/services/status/StatusService";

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
    const id = await createIncident(body);
    return c.json({ id }, 201);
  });

  r.patch("/incidents/:id", async (c) => {
    const { id } = parseParams(c, incidentIdParamSchema);
    const body = await parseBody(c, updateIncidentBodySchema);
    await updateIncident(id, body);
    return c.json({ ok: true });
  });

  r.delete("/incidents/:id", async (c) => {
    const { id } = parseParams(c, incidentIdParamSchema);
    await deleteIncident(id);
    return c.json({ ok: true });
  });

  r.post("/incidents/:id/updates", async (c) => {
    const { id: incidentId } = parseParams(c, incidentIdParamSchema);
    const body = await parseBody(c, createIncidentUpdateBodySchema);
    const id = await createIncidentUpdate(incidentId, body);
    return c.json({ id }, 201);
  });

  r.patch("/updates/:id", async (c) => {
    const { id } = parseParams(c, updateIdParamSchema);
    const body = await parseBody(c, updateIncidentUpdateBodySchema);
    await updateIncidentUpdate(id, body);
    return c.json({ ok: true });
  });

  r.delete("/updates/:id", async (c) => {
    const { id } = parseParams(c, updateIdParamSchema);
    await deleteIncidentUpdate(id);
    return c.json({ ok: true });
  });

  return r;
}

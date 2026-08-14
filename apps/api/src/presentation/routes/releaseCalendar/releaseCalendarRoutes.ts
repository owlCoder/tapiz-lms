import { Hono } from "hono";
import type { ReleaseCalendarEntry } from "../../../Domain/models/ReleaseCalendar";
import type { IReleaseCalendarService, ReleaseCalendarActor } from "../../../Domain/services/releaseCalendar/IReleaseCalendarService";
import { releaseCalendarContractManifest, releaseCalendarListContract, releaseCalendarScheduleContract, releaseCalendarUnscheduleContract, releaseContentCatalogContract } from "../../contracts/releaseCalendar/releaseCalendarContracts";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";

function actor(c: import("hono").Context): ReleaseCalendarActor {
  const user = c.get("user");
  const tenant = c.get("tenant");
  return { id: user.sub, role: user.role, universityId: tenant.universityId, facultyId: tenant.facultyId };
}

function serialize(value: ReleaseCalendarEntry) {
  return { ...value, releaseAt: value.releaseAt.toISOString(), createdAt: value.createdAt.toISOString(), updatedAt: value.updatedAt.toISOString() };
}

export function createReleaseCalendarRouter(service: IReleaseCalendarService): Hono {
  const router = new Hono();
  mountContractRouter(router, releaseCalendarContractManifest, {
    releaseCalendarList: async (c, { query }) => {
      const result = await service.list(actor(c), { startsAt: new Date(query.startsAt), endsAt: new Date(query.endsAt), subjectId: query.subjectId });
      return result.ok ? respond(c, releaseCalendarListContract, 200, result.value.map(serialize)) : sendError(c, result.error, result.statusCode);
    },
    releaseContentCatalog: async (c, { query }) => {
      const result = await service.listContent(actor(c), query.subjectId);
      return result.ok ? respond(c, releaseContentCatalogContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    releaseCalendarSchedule: async (c, { body }) => {
      const result = await service.schedule(actor(c), { ...body, releaseAt: new Date(body.releaseAt) });
      return result.ok ? respond(c, releaseCalendarScheduleContract, 201, serialize(result.value)) : sendError(c, result.error, result.statusCode);
    },
    releaseCalendarUnschedule: async (c, { params }) => {
      const result = await service.unschedule(actor(c), params.id);
      return result.ok && result.value ? respond(c, releaseCalendarUnscheduleContract, 204, undefined) : sendError(c, result.ok ? { code: "RESOURCE_NOT_FOUND", message: "Resource not found" } : result.error, result.ok ? 404 : result.statusCode);
    },
  });
  return router;
}

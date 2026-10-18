import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IAgendaService } from "../src/Domain/services/agenda/IAgendaService";

process.env.JWT_SECRET = "test-secret";
const studentToken = () => jwt.sign({ sub: 9, email: "student@example.com", role: "student" }, process.env.JWT_SECRET as string);

async function buildApp(service: Partial<IAgendaService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createAgendaRouter } = await import("../src/presentation/routes/agenda/agendaRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/agenda", createAgendaRouter(service as IAgendaService));
  return app;
}

const agenda = {
  start: new Date("2026-08-08T00:00:00.000Z"), end: new Date("2026-08-15T00:00:00.000Z"),
  items: [{
    id: "quiz:4", kind: "quiz" as const, title: "Week 1", subjectId: 2, subjectName: "Math",
    startsAt: new Date("2026-08-10T09:00:00.000Z"), endsAt: null, status: "upcoming" as const, location: null,
    target: { type: "quiz" as const, entityId: 4, subjectId: 2 },
  }],
};

test("agendaMy: rejects unauthenticated requests", async () => {
  const app = await buildApp({ getMyAgenda: async () => ({ ok: true, value: agenda }) });
  assert.equal((await app.request("/agenda/my")).status, 401);
});

test("agendaMy: returns only normalized entity targets and serialized dates", async () => {
  const app = await buildApp({ getMyAgenda: async () => ({ ok: true, value: agenda }) });
  const response = await app.request("/agenda/my", { headers: { authorization: `Bearer ${studentToken()}` } });
  assert.equal(response.status, 200);
  const body = await response.json() as { items: Array<{ startsAt: string; target: { entityId: number; url?: string } }> };
  assert.equal(body.items[0]?.startsAt, "2026-08-10T09:00:00.000Z");
  assert.equal(body.items[0]?.target.entityId, 4);
  assert.equal(body.items[0]?.target.url, undefined);
});

test("agendaMy: rejects an invalid date query before the service", async () => {
  const app = await buildApp({ getMyAgenda: async () => ({ ok: true, value: agenda }) });
  const response = await app.request("/agenda/my?start=not-a-date", { headers: { authorization: `Bearer ${studentToken()}` } });
  assert.equal(response.status, 400);
});


test("agendaMy: accepts Android midnight queries with seconds and preserves student-only access", async () => {
  const app = await buildApp({ getMyAgenda: async () => ({ ok: true, value: agenda }) });
  const dates = new URLSearchParams({ start: "2026-10-18T00:00:00+02:00", end: "2026-10-25T00:00:00+02:00" });
  assert.equal((await app.request(`/agenda/my?${dates}`, { headers: { authorization: `Bearer ${studentToken()}` } })).status, 200);
  const assistant = jwt.sign({ sub: 7, email: "assistant@example.com", role: "assistant" }, process.env.JWT_SECRET as string);
  assert.equal((await app.request(`/agenda/my?${dates}`, { headers: { authorization: `Bearer ${assistant}` } })).status, 403);
});

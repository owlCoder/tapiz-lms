import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IReleaseCalendarService } from "../src/Domain/services/releaseCalendar/IReleaseCalendarService";

process.env.JWT_SECRET = "test-secret";

async function buildApp(service: Partial<IReleaseCalendarService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createReleaseCalendarRouter } = await import("../src/presentation/routes/releaseCalendar/releaseCalendarRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/release-calendar", createReleaseCalendarRouter(service as IReleaseCalendarService));
  return app;
}

const sampleOption = { contentType: "material" as const, contentId: 10, subjectId: 4, title: "Week one" };

const assistantToken = () =>
  jwt.sign({ sub: 7, email: "assistant@example.com", role: "assistant", universityId: 1, facultyId: 2 }, process.env.JWT_SECRET as string);
const studentToken = () =>
  jwt.sign({ sub: 1, email: "student@example.com", role: "student", universityId: 1, facultyId: 2 }, process.env.JWT_SECRET as string);

test("releaseContentCatalog: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listContent: async () => ({ ok: true, value: [sampleOption] }) });

  const res = await app.request("/release-calendar/catalog?subjectId=4");

  assert.equal(res.status, 401);
});

test("releaseContentCatalog: a non-assistant/manager role is rejected with 403", async () => {
  const app = await buildApp({ listContent: async () => ({ ok: true, value: [sampleOption] }) });

  const res = await app.request("/release-calendar/catalog?subjectId=4", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("releaseContentCatalog: missing subjectId query param is rejected with 400", async () => {
  const app = await buildApp({ listContent: async () => ({ ok: true, value: [sampleOption] }) });

  const res = await app.request("/release-calendar/catalog", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("releaseContentCatalog: an assistant gets a schema-valid catalog as 200", async () => {
  let receivedSubjectId: number | undefined;
  const app = await buildApp({
    listContent: async (_actor, subjectId) => {
      receivedSubjectId = subjectId;
      return { ok: true, value: [sampleOption] };
    },
  });

  const res = await app.request("/release-calendar/catalog?subjectId=4", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedSubjectId, 4);
  const body = (await res.json()) as Array<{ contentId: number }>;
  assert.equal(body[0]?.contentId, 10);
});

test("releaseContentCatalog: an invalid response shape (non-string title) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    listContent: async () => ({ ok: true, value: [{ ...sampleOption, title: 123 as unknown as string }] }),
  });

  const res = await app.request("/release-calendar/catalog?subjectId=4", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

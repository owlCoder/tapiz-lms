import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { INewsService } from "../src/Domain/services/news/INewsService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(newsService: Partial<INewsService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createNewsRouter } = await import("../src/presentation/routes/news/newsRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/news", createNewsRouter(newsService as INewsService));
  return app;
}

const samplePost = {
  id: 1,
  title: "Maintenance window",
  summary: "Brief downtime expected",
  contentMarkdown: "We will be down for maintenance.",
  type: "maintenance" as const,
  published: true,
  authorId: 7,
  authorRole: "super_admin",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  publishedAt: "2026-01-01T00:00:00.000Z",
};

test("newsListPublic: no auth required, returns a schema-valid list as 200", async () => {
  const app = await buildApp({
    listPublic: async () => ({ ok: true, value: [samplePost] }),
  });

  const res = await app.request("/news/public");

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("newsListPublic: an invalid response shape (bad `type` enum) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    listPublic: async () => ({
      ok: true,
      // "alert" is not in the newsTypeSchema enum — simulates a service/DB drift from the contract.
      value: [{ ...samplePost, type: "alert" as never }],
    }),
  });

  const res = await app.request("/news/public");

  assert.equal(res.status, 500);
});

test("newsListAll: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    listAll: async () => ({ ok: true, value: [samplePost] }),
  });

  const res = await app.request("/news");

  assert.equal(res.status, 401);
});

test("newsListAll: a non-super_admin role is rejected with 403", async () => {
  const app = await buildApp({
    listAll: async () => ({ ok: true, value: [samplePost] }),
  });

  const token = signToken({ sub: 1, email: "student@example.com", role: "student" });
  const res = await app.request("/news", {
    headers: { authorization: `Bearer ${token}` },
  });

  assert.equal(res.status, 403);
});

test("newsListAll: super_admin gets a schema-valid list as 200", async () => {
  const app = await buildApp({
    listAll: async () => ({ ok: true, value: [samplePost] }),
  });

  const token = signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
  const res = await app.request("/news", {
    headers: { authorization: `Bearer ${token}` },
  });

  assert.equal(res.status, 200);
});

test("newsCreate: an invalid body (missing required fields) is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({
    create: async () => ({ ok: true, value: samplePost }),
  });

  const token = signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
  const res = await app.request("/news", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "x" }),
  });

  assert.equal(res.status, 400);
});

test("newsCreate: a schema-valid body from a super_admin is created as 201", async () => {
  const app = await buildApp({
    create: async () => ({ ok: true, value: samplePost }),
  });

  const token = signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
  const res = await app.request("/news", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      title: "Maintenance window",
      summary: "Brief downtime expected",
      contentMarkdown: "We will be down for maintenance.",
      type: "maintenance",
    }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 1);
});

test("newsUpdate: a not-found service error surfaces as 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    update: async () => ErrCode(MessageCode.NEWS_NOT_FOUND),
  });

  const token = signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
  const res = await app.request("/news/999", {
    method: "PATCH",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Updated title here" }),
  });

  assert.equal(res.status, 404);
});

test("newsUpdate: an invalid response shape (missing `authorRole`) is rejected, not sent as 200", async () => {
  const { authorRole, ...withoutAuthorRole } = samplePost;
  const app = await buildApp({
    update: async () => ({ ok: true, value: withoutAuthorRole as never }),
  });

  const token = signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
  const res = await app.request("/news/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Updated title here" }),
  });

  assert.equal(res.status, 500);
});

test("newsDelete: a schema-valid delete returns the preserved `{ ok: true }` body", async () => {
  const app = await buildApp({
    delete: async () => ({ ok: true, value: undefined }),
  });

  const token = signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
  const res = await app.request("/news/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${token}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean };
  assert.equal(body.ok, true);
});

test("newsDelete: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    delete: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/news/1", { method: "DELETE" });

  assert.equal(res.status, 401);
});

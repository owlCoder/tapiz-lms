import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { MediaLibraryService } from "../src/Application/services/media/MediaLibraryService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(service: Partial<MediaLibraryService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createMediaLibraryRouter } = await import("../src/presentation/routes/media/mediaLibraryRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/media-library", createMediaLibraryRouter(service as MediaLibraryService));
  return app;
}

const sampleImage = {
  fileId: "8f14e45f-ceea-4d8d-8c31-0e0c1e5f4c5f",
  name: "diagram.png",
  mimeType: "image/png",
  sizeBytes: 1024,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const assistantToken = () => jwt.sign({ sub: 7, email: "assistant@example.com", role: "assistant" }, process.env.JWT_SECRET as string);
const studentToken = () => jwt.sign({ sub: 1, email: "student@example.com", role: "student" }, process.env.JWT_SECRET as string);

test("mediaLibraryList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listImages: async () => ({ ok: true, value: [sampleImage] }) });

  const res = await app.request("/media-library/subjects/3/images");

  assert.equal(res.status, 401);
});

test("mediaLibraryList: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ listImages: async () => ({ ok: true, value: [sampleImage] }) });

  const res = await app.request("/media-library/subjects/3/images", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("mediaLibraryList: an assistant gets a schema-valid library as 200", async () => {
  const app = await buildApp({ listImages: async () => ({ ok: true, value: [sampleImage] }) });

  const res = await app.request("/media-library/subjects/3/images", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ fileId: string }>;
  assert.equal(body[0]?.fileId, sampleImage.fileId);
});

test("mediaLibraryList: an invalid response shape (non-uuid fileId) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    listImages: async () => ({ ok: true, value: [{ ...sampleImage, fileId: "not-a-uuid" }] }),
  });

  const res = await app.request("/media-library/subjects/3/images", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("mediaLibraryDelete: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ deleteImage: async () => ({ ok: true, value: undefined }) });

  const res = await app.request(`/media-library/subjects/3/images/${sampleImage.fileId}`, { method: "DELETE" });

  assert.equal(res.status, 401);
});

test("mediaLibraryDelete: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ deleteImage: async () => ({ ok: true, value: undefined }) });

  const res = await app.request(`/media-library/subjects/3/images/${sampleImage.fileId}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("mediaLibraryDelete: an assistant deleting their own subject's image gets 200", async () => {
  let receivedArgs: unknown[] = [];
  const app = await buildApp({
    deleteImage: async (...args) => {
      receivedArgs = args;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request(`/media-library/subjects/3/images/${sampleImage.fileId}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean };
  assert.equal(body.ok, true);
  assert.deepEqual(receivedArgs, [7, 3, sampleImage.fileId]);
});

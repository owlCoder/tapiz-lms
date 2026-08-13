import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IPostService } from "../src/Domain/services/post/IPostService";
import type { IPostTemplateService } from "../src/Domain/services/post/IPostTemplateService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

function fakePlanDefinitionService(features: string[]): IPlanDefinitionService {
  return {
    listPlans: async () => ({ ok: true, value: [] }),
    getPlan: async () => ({ ok: true, value: null }),
    getPlanByName: async () => ({ ok: true, value: { id: 1, name: "pro", features } as never }),
    createPlan: async () => ({ ok: true, value: {} as never }),
    updatePlan: async () => ({ ok: true, value: {} as never }),
  };
}

async function buildApp(
  postService: Partial<IPostService>,
  planFeatures: string[] = ["posts"],
  postTemplateService: Partial<IPostTemplateService> = {},
) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createPostRouter } = await import("../src/presentation/routes/post/postRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route("/posts", createPostRouter(
    postService as IPostService,
    postTemplateService as IPostTemplateService,
  ));
  return app;
}

const studentToken = (sub = 5) => signToken({ sub, email: "student@example.com", role: "student" });
const assistantToken = (sub = 7) => signToken({ sub, email: "assistant@example.com", role: "assistant" });

const sampleAttachment = {
  id: 1,
  post_id: 10,
  fileId: "file-abc",
  fileName: "syllabus.pdf",
  mimeType: "application/pdf",
  size: 1024,
  uploadedAt: "2026-01-01T00:00:00.000Z",
};

const samplePostSummary = {
  id: 10,
  title: "Welcome",
  contentPreview: "Welcome to the course",
  isPublished: true,
  subject_id: 5,
  assistant_id: 7,
  attachmentCount: 1,
  attachments: [sampleAttachment],
  publishAt: null,
  expiresAt: null,
  lockAfter: null,
  notifyOnPublish: false,
  publishToAllGroups: false,
  pinnedAt: null,
  poll: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const samplePostPage = { data: [samplePostSummary], total: 1, totalPages: 1, page: 1 };

const samplePostDetail = {
  id: 10,
  title: "Welcome",
  content: "Welcome to the course",
  isPublished: true,
  subject_id: 5,
  assistant_id: 7,
  attachments: [sampleAttachment],
  publishAt: null,
  expiresAt: null,
  lockAfter: null,
  notifyOnPublish: false,
  publishToAllGroups: false,
  pinnedAt: null,
  poll: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const samplePostModel = {
  id: 10,
  title: "Welcome",
  content: "Welcome to the course",
  isPublished: true,
  subject_id: 5,
  assistant_id: 7,
  publishAt: null,
  expiresAt: null,
  lockAfter: null,
  notifyOnPublish: false,
  publishToAllGroups: false,
  pinnedAt: null,
  poll: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

// ── postListBySubject ────────────────────────────────────────────────────────

test("postListBySubject: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getBySubject: async () => ({ ok: true, value: samplePostPage }),
  });

  const res = await app.request("/posts/subject/5");

  assert.equal(res.status, 401);
});

test("postListBySubject: a student gets publishedOnly=true and a schema-valid page as 200", async () => {
  let receivedPublishedOnly: boolean | undefined;
  const app = await buildApp({
    getBySubject: async (_subjectId, publishedOnly) => {
      receivedPublishedOnly = publishedOnly;
      return { ok: true, value: samplePostPage };
    },
  });

  const res = await app.request("/posts/subject/5?page=1&limit=10", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedPublishedOnly, true);
  const body = (await res.json()) as { data: Array<{ id: number }> };
  assert.equal(body.data[0]?.id, 10);
});

test("postListBySubject: an assistant gets publishedOnly=false", async () => {
  let receivedPublishedOnly: boolean | undefined;
  const app = await buildApp({
    getBySubject: async (_subjectId, publishedOnly) => {
      receivedPublishedOnly = publishedOnly;
      return { ok: true, value: samplePostPage };
    },
  });

  const res = await app.request("/posts/subject/5", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedPublishedOnly, false);
});

// ── postAttachmentDownload ───────────────────────────────────────────────────

test("postAttachmentDownload: returns the signed url wrapped as { url }", async () => {
  const app = await buildApp({
    getAttachmentDownloadUrl: async () => ({ ok: true, value: "https://files.example.com/signed" }),
  });

  const res = await app.request("/posts/attachments/1/download", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { url: string };
  assert.equal(body.url, "https://files.example.com/signed");
});

// ── postGetById ──────────────────────────────────────────────────────────────

test("postGetById: a student requesting an unpublished post gets 404 (POST_NOT_FOUND)", async () => {
  const app = await buildApp({
    getById: async () => ({
      ok: true,
      value: { ...samplePostDetail, isPublished: false },
    }),
  });

  const res = await app.request("/posts/10", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "POST_NOT_FOUND");
});

test("postGetById: an assistant can see an unpublished post", async () => {
  const app = await buildApp({
    getById: async () => ({
      ok: true,
      value: { ...samplePostDetail, isPublished: false },
    }),
  });

  const res = await app.request("/posts/10", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
});

test("postGetById: a schema-valid published post is returned as 200", async () => {
  const app = await buildApp({
    getById: async () => ({ ok: true, value: samplePostDetail }),
  });

  const res = await app.request("/posts/10", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 10);
});

// ── postCreate ───────────────────────────────────────────────────────────────

test("postCreate: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({
    create: async () => ({ ok: true, value: samplePostModel }),
  });

  const res = await app.request("/posts/subject/5", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Hello", content: "Body" }),
  });

  assert.equal(res.status, 403);
});

test("postCreate: an assistant without the `posts` feature is rejected with 403", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: samplePostModel }) }, []);

  const res = await app.request("/posts/subject/5", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Hello", content: "Body" }),
  });

  assert.equal(res.status, 403);
});

test("postCreate: an invalid body (missing required fields) is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({
    create: async () => ({ ok: true, value: samplePostModel }),
  });

  const res = await app.request("/posts/subject/5", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "" }),
  });

  assert.equal(res.status, 400);
});

test("postCreate: a schema-valid body from an assistant with the feature is created as 201", async () => {
  let receivedDto: unknown;
  const app = await buildApp({
    create: async (_assistantId, _subjectId, dto) => {
      receivedDto = dto;
      return { ok: true, value: samplePostModel };
    },
  });

  const res = await app.request("/posts/subject/5", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Welcome", content: "Welcome to the course" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 10);
  assert.deepEqual(receivedDto, {
    title: "Welcome",
    content: "Welcome to the course",
    isPublished: false,
    publishAt: null,
    expiresAt: null,
    notifyOnPublish: false,
    publishToAllGroups: false,
    pollClosesAt: null,
    pollOptions: undefined,
  });
});

// ── postUpdate ───────────────────────────────────────────────────────────────

test("postUpdate: a not-found service error surfaces as 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    update: async () => ErrCode(MessageCode.POST_NOT_FOUND),
  });

  const res = await app.request("/posts/999", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Updated title" }),
  });

  assert.equal(res.status, 404);
});

test("postUpdate: `pinned` reaches the service (not dropped by the update whitelist)", async () => {
  // PostBaseService.update rebuilds an explicit whitelist patch rather than spreading the dto,
  // so a new field silently vanishes unless it is added there too.
  let receivedPinned: boolean | undefined;
  const app = await buildApp({
    update: async (_assistantId, _id, dto) => {
      receivedPinned = dto.pinned;
      return { ok: true, value: { ...samplePostModel, pinnedAt: "2026-01-02T00:00:00.000Z" } };
    },
  });

  const res = await app.request("/posts/10", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ pinned: true }),
  });

  assert.equal(res.status, 200);
  assert.equal(receivedPinned, true);
  const body = (await res.json()) as { pinnedAt: string | null };
  assert.equal(body.pinnedAt, "2026-01-02T00:00:00.000Z");
});

test("postUpdate: `pinned: false` is forwarded as an unpin, not treated as absent", async () => {
  // `false` is falsy, so an `if (dto.pinned)` guard anywhere in the chain would turn "unpin"
  // into a silent no-op.
  let receivedPinned: boolean | undefined;
  let called = false;
  const app = await buildApp({
    update: async (_assistantId, _id, dto) => {
      called = true;
      receivedPinned = dto.pinned;
      return { ok: true, value: samplePostModel };
    },
  });

  const res = await app.request("/posts/10", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ pinned: false }),
  });

  assert.equal(res.status, 200);
  assert.equal(called, true);
  assert.equal(receivedPinned, false);
});

test("postUpdate: an empty body is rejected with 400", async () => {
  const app = await buildApp({
    update: async () => ({ ok: true, value: samplePostModel }),
  });

  const res = await app.request("/posts/10", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 400);
});

test("postUpdate: a schema-valid partial update returns 200 with the updated model", async () => {
  const app = await buildApp({
    update: async () => ({ ok: true, value: { ...samplePostModel, title: "Updated title" } }),
  });

  const res = await app.request("/posts/10", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Updated title" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { title: string };
  assert.equal(body.title, "Updated title");
});

// ── postSchedule ─────────────────────────────────────────────────────────────

test("postSchedule: without the `posts` feature is rejected with 403", async () => {
  const app = await buildApp({ schedule: async () => ({ ok: true, value: samplePostModel }) }, []);

  const res = await app.request("/posts/10/schedule", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ publishAt: "2026-02-01T00:00:00.000Z" }),
  });

  assert.equal(res.status, 403);
});

test("postSchedule: a schema-valid body returns 200 with the scheduled model", async () => {
  const app = await buildApp({
    schedule: async () => ({ ok: true, value: samplePostModel }),
  });

  const res = await app.request("/posts/10/schedule", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ publishAt: null }),
  });

  assert.equal(res.status, 200);
});

// ── postDelete ───────────────────────────────────────────────────────────────

test("postDelete: a schema-valid delete returns the preserved Serbian message", async () => {
  const app = await buildApp({
    delete: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/posts/10", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Objava obrisana");
});

test("postDelete: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({
    delete: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/posts/10", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

// ── postUploadAttachment ─────────────────────────────────────────────────────

test("postUploadAttachment: missing 'file' field is rejected with 400 (FILE_FIELD_REQUIRED)", async () => {
  const app = await buildApp({
    uploadAttachment: async () => ({ ok: true, value: sampleAttachment }),
  });

  const form = new FormData();
  form.append("notFile", "x");

  const res = await app.request("/posts/10/attachments", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
    body: form,
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "FILE_FIELD_REQUIRED");
});

test("postUploadAttachment: a valid file upload returns a schema-valid attachment as 201", async () => {
  const app = await buildApp({
    uploadAttachment: async () => ({ ok: true, value: sampleAttachment }),
  });

  const form = new FormData();
  form.append("file", new File(["hello"], "syllabus.pdf", { type: "application/pdf" }));

  const res = await app.request("/posts/10/attachments", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
    body: form,
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; fileName: string };
  assert.equal(body.id, 1);
  assert.equal(body.fileName, "syllabus.pdf");
});

test("postUploadAttachment: a disallowed mime type is rejected with 415", async () => {
  const app = await buildApp({
    uploadAttachment: async () => ({ ok: true, value: sampleAttachment }),
  });

  const form = new FormData();
  form.append("file", new File(["x"], "script.exe", { type: "application/x-msdownload" }));

  const res = await app.request("/posts/10/attachments", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
    body: form,
  });

  assert.equal(res.status, 415);
});

// ── postDeleteAttachment ─────────────────────────────────────────────────────

test("postDeleteAttachment: a schema-valid delete returns the preserved Serbian message", async () => {
  const app = await buildApp({
    deleteAttachment: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/posts/10/attachments/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Fajl obrisan");
});

test("postDeleteAttachment: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    deleteAttachment: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/posts/10/attachments/1", { method: "DELETE" });

  assert.equal(res.status, 401);
});

// ── postTemplate* (#82) ──────────────────────────────────────────────────────

const sampleTemplate = {
  id: 3,
  assistant_id: 7,
  // Existing account-global templates predate subject scoping and serialize as null.
  subjectId: null,
  name: "Weekly lab reminder",
  title: "Lab this week",
  content: "{\"type\":\"doc\"}",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

test("postTemplateList: an assistant gets a schema-valid list as 200", async () => {
  const app = await buildApp({}, ["posts"], {
    list: async () => ({ ok: true, value: [sampleTemplate] }),
  });

  const res = await app.request("/posts/templates", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; name: string }>;
  assert.equal(body[0]?.name, "Weekly lab reminder");
});

test("postTemplateList: `/posts/templates` is not shadowed by `GET /posts/:id`", async () => {
  // mountContractRouter registers in manifest order, so the literal /templates route must be
  // declared before the /:id param route. If that order regresses, this request reaches
  // postGetById with id="templates" and fails param coercion (400) instead of listing.
  let getByIdCalled = false;
  const app = await buildApp(
    { getById: async () => { getByIdCalled = true; return { ok: true, value: samplePostDetail }; } },
    ["posts"],
    { list: async () => ({ ok: true, value: [] }) },
  );

  const res = await app.request("/posts/templates", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(getByIdCalled, false);
  assert.deepEqual(await res.json(), []);
});

test("postTemplateCreate: a schema-valid body is created as 201", async () => {
  const app = await buildApp({}, ["posts"], {
    create: async () => ({ ok: true, value: sampleTemplate }),
  });

  const res = await app.request("/posts/templates", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Weekly lab reminder", content: "{\"type\":\"doc\"}" }),
  });

  assert.equal(res.status, 201);
});

test("postTemplateCreate: a body without content is rejected with 400", async () => {
  const app = await buildApp({}, ["posts"], {
    create: async () => ({ ok: true, value: sampleTemplate }),
  });

  const res = await app.request("/posts/templates", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "No body" }),
  });

  assert.equal(res.status, 400);
});

test("postTemplateCreate: a student is rejected with 403", async () => {
  const app = await buildApp({}, ["posts"], {
    create: async () => ({ ok: true, value: sampleTemplate }),
  });

  const res = await app.request("/posts/templates", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Nope", content: "{}" }),
  });

  assert.equal(res.status, 403);
});

test("postTemplateUpdate: another assistant's template surfaces as 404, not 403", async () => {
  // Ownership is the assistant_id predicate on the UPDATE, so a foreign template is
  // indistinguishable from a missing one — and must stay that way in the response.
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({}, ["posts"], {
    update: async () => ErrCode(MessageCode.POST_TEMPLATE_NOT_FOUND),
  });

  const res = await app.request("/posts/templates/999", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Renamed" }),
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "POST_TEMPLATE_NOT_FOUND");
});

test("postTemplateDelete: a successful delete returns { ok: true }", async () => {
  const app = await buildApp({}, ["posts"], {
    delete: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/posts/templates/3", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("postTemplateDelete: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({}, ["posts"], {
    delete: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/posts/templates/3", { method: "DELETE" });

  assert.equal(res.status, 401);
});

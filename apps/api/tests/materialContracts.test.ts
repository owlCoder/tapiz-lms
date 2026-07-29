import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IMaterialService } from "../src/Domain/services/material/IMaterialService";
import type { IMaterialPublicTokenService } from "../src/Domain/services/material/IMaterialPublicTokenService";
import type { IMaterialArchiveService } from "../src/Domain/services/material/IMaterialArchiveService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

// `materialCreate`/`materialSchedule` carry `requiredFeatures: ["materials"]` —
// `requireFeature` (planGuard.ts) reads `c.get("planDefinitionService")`, which the real app
// wires as global middleware. Same fake/wiring pattern as `notificationContracts.test.ts`.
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
  materialService: Partial<IMaterialService>,
  tokenService: Partial<IMaterialPublicTokenService> = {},
  planFeatures: string[] = ["materials"],
  archiveService: Partial<IMaterialArchiveService> = {},
) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createMaterialRouter } = await import("../src/Presentation/routes/material/materialRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route(
    "/materials",
    createMaterialRouter(materialService as IMaterialService, tokenService as IMaterialPublicTokenService, archiveService as IMaterialArchiveService),
  );
  return app;
}

async function buildPublicApp(tokenService: Partial<IMaterialPublicTokenService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createPublicMaterialRouter } = await import("../src/Presentation/routes/material/materialPublicRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/public/materials", createPublicMaterialRouter(tokenService as IMaterialPublicTokenService));
  return app;
}

const assistantToken = (sub = 7) => signToken({ sub, email: "assistant@example.com", role: "assistant" });
const studentToken = (sub = 5) => signToken({ sub, email: "student@example.com", role: "student" });

const sampleAttachment = {
  id: 1,
  material_id: 10,
  fileId: "file-abc",
  fileName: "lecture.pdf",
  mimeType: "application/pdf",
  size: 1024,
  uploadedAt: "2026-06-01T00:00:00.000Z",
};

const sampleMaterial = {
  id: 10,
  title: "Lecture 1",
  description: "Intro",
  folder: "",
  sortOrder: 0,
  subject_id: 3,
  assistant_id: 7,
  isPublished: true,
  isLocked: false,
  publishAt: null,
  expiresAt: null,
  lockAfter: null,
  notifyOnPublish: false,
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
};

const sampleSummary = {
  ...sampleMaterial,
  attachmentCount: 1,
  attachments: [sampleAttachment],
};

const sampleDetail = {
  ...sampleMaterial,
  attachments: [sampleAttachment],
};

// ── materialGetBySubjectGrouped ─────────────────────────────────────────────

test("materialGetBySubjectGrouped: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getBySubjectGrouped: async () => ({ ok: true, value: [sampleSummary] }) });

  const res = await app.request("/materials/subject/3/grouped");

  assert.equal(res.status, 401);
});

test("materialGetBySubjectGrouped: an assistant gets a schema-valid summary array as 200, visibleOnly=false", async () => {
  let receivedVisibleOnly: unknown;
  const app = await buildApp({
    getBySubjectGrouped: async (_subjectId, _caller, visibleOnly) => {
      receivedVisibleOnly = visibleOnly;
      return { ok: true, value: [sampleSummary] };
    },
  });

  const res = await app.request("/materials/subject/3/grouped", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<typeof sampleSummary>;
  assert.equal(body.length, 1);
  assert.equal(body[0]?.attachmentCount, 1);
  assert.equal(receivedVisibleOnly, false);
});

test("materialGetBySubjectGrouped: a student request passes visibleOnly=true", async () => {
  let receivedVisibleOnly: unknown;
  const app = await buildApp({
    getBySubjectGrouped: async (_subjectId, _caller, visibleOnly) => {
      receivedVisibleOnly = visibleOnly;
      return { ok: true, value: [] };
    },
  });

  const res = await app.request("/materials/subject/3/grouped", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedVisibleOnly, true);
});

test("materialGetBySubjectGrouped: a non-numeric subjectId is rejected with 400", async () => {
  const app = await buildApp({ getBySubjectGrouped: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/materials/subject/abc/grouped", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

// ── materialGetBySubject ────────────────────────────────────────────────────

test("materialGetBySubject: a schema-valid page is returned as 200 with page/limit forwarded", async () => {
  let received: unknown;
  const app = await buildApp({
    getBySubject: async (subjectId, _caller, page, limit, visibleOnly) => {
      received = { subjectId, page, limit, visibleOnly };
      return { ok: true, value: { data: [sampleSummary], total: 1, totalPages: 1, page: 2 } };
    },
  });

  const res = await app.request("/materials/subject/3?page=2&limit=5", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { page: number; data: unknown[] };
  assert.equal(body.page, 2);
  assert.equal(body.data.length, 1);
  assert.deepEqual(received, { subjectId: 3, page: 2, limit: 5, visibleOnly: false });
});

// ── materialGetAttachmentDownloadUrl ─────────────────────────────────────────

test("materialGetAttachmentDownloadUrl: returns the signed URL as JSON, not a binary stream", async () => {
  const app = await buildApp({
    getAttachmentDownloadUrl: async () => ({ ok: true, value: "https://storage.example.com/signed?x=1" }),
  });

  const res = await app.request("/materials/attachments/1/download", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { url: string };
  assert.equal(body.url, "https://storage.example.com/signed?x=1");
});

test("materialGetAttachmentDownloadUrl: a missing attachment surfaces 404 with the structured code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getAttachmentDownloadUrl: async () => ErrCode(MessageCode.MATERIAL_NOT_FOUND) });

  const res = await app.request("/materials/attachments/999/download", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "MATERIAL_NOT_FOUND");
});

// ── materialGetById ──────────────────────────────────────────────────────────

test("materialGetById: an assistant sees an unpublished/expired material (no visibility filtering)", async () => {
  const expired = { ...sampleDetail, expiresAt: "2020-01-01T00:00:00.000Z" };
  const app = await buildApp({ getById: async () => ({ ok: true, value: expired }) });

  const res = await app.request("/materials/10", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
});

test("materialGetById: a student hitting a not-yet-published material gets 404 MATERIAL_NOT_FOUND (overrides the service result)", async () => {
  const futurePublish = { ...sampleDetail, publishAt: "2099-01-01T00:00:00.000Z" };
  const app = await buildApp({ getById: async () => ({ ok: true, value: futurePublish }) });

  const res = await app.request("/materials/10", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "MATERIAL_NOT_FOUND");
});

test("materialGetById: a student sees a currently-visible (published, unexpired) material", async () => {
  const app = await buildApp({ getById: async () => ({ ok: true, value: sampleDetail }) });

  const res = await app.request("/materials/10", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 10);
});

// ── materialCreate ───────────────────────────────────────────────────────────

test("materialCreate: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: sampleMaterial }) });

  const res = await app.request("/materials/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "New" }),
  });

  assert.equal(res.status, 403);
});

test("materialCreate: an assistant creates a material, defaults applied, returns 201", async () => {
  let received: unknown;
  const app = await buildApp({
    create: async (assistantId, subjectId, dto) => {
      received = { assistantId, subjectId, dto };
      return { ok: true, value: sampleMaterial };
    },
  });

  const res = await app.request("/materials/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken(9)}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "New material" }),
  });

  assert.equal(res.status, 201);
  assert.deepEqual(received, {
    assistantId: 9,
    subjectId: 3,
    dto: {
      title: "New material",
      description: "",
      folder: "",
      publishAt: null,
      expiresAt: null,
      notifyOnPublish: false,
    },
  });
});

test("materialCreate: an empty title is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: sampleMaterial }) });

  const res = await app.request("/materials/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "" }),
  });

  assert.equal(res.status, 400);
});

test("materialCreate: an assistant whose plan lacks the `materials` feature is rejected with 403", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: sampleMaterial }) }, {}, []);

  const res = await app.request("/materials/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "New material" }),
  });

  assert.equal(res.status, 403);
});

// ── materialUpdate ───────────────────────────────────────────────────────────

test("materialUpdate: explicit null publishAt clears the field (kept distinct from omitted/undefined)", async () => {
  let receivedDto: unknown;
  const app = await buildApp({
    update: async (_assistantId, _id, dto) => {
      receivedDto = dto;
      return { ok: true, value: sampleMaterial };
    },
  });

  const res = await app.request("/materials/10", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ publishAt: null }),
  });

  assert.equal(res.status, 200);
  assert.equal((receivedDto as { publishAt: unknown }).publishAt, null);
});

test("materialUpdate: an empty body is rejected with 400 (schema requires at least one field)", async () => {
  const app = await buildApp({ update: async () => ({ ok: true, value: sampleMaterial }) });

  const res = await app.request("/materials/10", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 400);
});

// ── materialReorder ──────────────────────────────────────────────────────────

test("materialReorder: reorders and returns the Serbian confirmation message as 200", async () => {
  let receivedIds: unknown;
  const app = await buildApp({
    reorderInFolder: async (_assistantId, orderedIds) => {
      receivedIds = orderedIds;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/materials/reorder", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ orderedIds: [3, 1, 2] }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Redosled ažuriran");
  assert.deepEqual(receivedIds, [3, 1, 2]);
});

// ── materialSchedule ─────────────────────────────────────────────────────────

test("materialSchedule: schedules a publish date and returns the updated material as 200", async () => {
  let received: unknown;
  const app = await buildApp({
    schedule: async (assistantId, id, publishAt, notifyOnPublish) => {
      received = { assistantId, id, publishAt, notifyOnPublish };
      return { ok: true, value: sampleMaterial };
    },
  });

  const res = await app.request("/materials/10/schedule", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken(4)}`, "content-type": "application/json" },
    body: JSON.stringify({ publishAt: "2026-07-01T00:00:00.000Z", notifyOnPublish: true }),
  });

  assert.equal(res.status, 200);
  assert.equal((received as { notifyOnPublish: boolean }).notifyOnPublish, true);
  assert.ok((received as { publishAt: Date }).publishAt instanceof Date);
});

// ── materialDelete ───────────────────────────────────────────────────────────

test("materialDelete: deletes and returns the Serbian confirmation message as 200", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/materials/10", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Materijal obrisan");
});

test("materialDelete: a not-owned material surfaces MATERIAL_NOT_FOUND_OR_FORBIDDEN as 403", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ delete: async () => ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN) });

  const res = await app.request("/materials/10", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

// ── materialDeleteAttachment ─────────────────────────────────────────────────

test("materialDeleteAttachment: deletes and returns the Serbian confirmation message as 200", async () => {
  let received: unknown;
  const app = await buildApp({
    deleteAttachment: async (assistantId, materialId, attachmentId) => {
      received = { assistantId, materialId, attachmentId };
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/materials/10/attachments/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken(2)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Fajl obrisan");
  assert.deepEqual(received, { assistantId: 2, materialId: 10, attachmentId: 1 });
});

// ── public-token endpoints ───────────────────────────────────────────────────

test("materialCreatePublicToken: creates a token, returns 201", async () => {
  const app = await buildApp(
    {},
    { createToken: async () => ({ ok: true, value: { token: "tok-abc", expiresAt: null } }) },
  );

  const res = await app.request("/materials/10/public-token", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { token: string };
  assert.equal(body.token, "tok-abc");
});

test("materialGetPublicToken: no active token returns bare null as 200 (not an error)", async () => {
  const app = await buildApp({}, { getToken: async () => ({ ok: true, value: null }) });

  const res = await app.request("/materials/10/public-token", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body, null);
});

test("materialRevokePublicToken: revokes and returns the Serbian confirmation message as 200", async () => {
  const app = await buildApp({}, { revokeToken: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/materials/10/public-token", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Token opozvan");
});

// ── BLOCKED route: multipart upload stays on the legacy (non-contract) handler ──

test("uploadAttachment (legacy, not contract-migrated): a successful upload returns 201", async () => {
  let received: unknown;
  const app = await buildApp({
    uploadAttachment: async (assistantId, materialId, fileName, mimeType, buffer) => {
      received = { assistantId, materialId, fileName, mimeType, size: buffer.length };
      return { ok: true, value: sampleAttachment };
    },
  });

  const form = new FormData();
  form.append("file", new File([new Uint8Array([1, 2, 3])], "notes.pdf", { type: "application/pdf" }));

  const res = await app.request("/materials/10/attachments", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken(6)}` },
    body: form,
  });

  assert.equal(res.status, 201);
  assert.deepEqual(received, { assistantId: 6, materialId: 10, fileName: "notes.pdf", mimeType: "application/pdf", size: 3 });
});

test("uploadAttachment (legacy, not contract-migrated): a missing file field is rejected with 400 FILE_FIELD_REQUIRED", async () => {
  const app = await buildApp({ uploadAttachment: async () => ({ ok: true, value: sampleAttachment }) });

  const form = new FormData();
  form.append("notAFile", "hello");

  const res = await app.request("/materials/10/attachments", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
    body: form,
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "FILE_FIELD_REQUIRED");
});

test("uploadAttachment (legacy, not contract-migrated): a disallowed MIME type is rejected with 415", async () => {
  const app = await buildApp({ uploadAttachment: async () => ({ ok: true, value: sampleAttachment }) });

  const form = new FormData();
  form.append("file", new File([new Uint8Array([1])], "script.exe", { type: "application/x-msdownload" }));

  const res = await app.request("/materials/10/attachments", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
    body: form,
  });

  assert.equal(res.status, 415);
});

// ── public material routes (materialPublicRoutes.ts) ────────────────────────

test("publicMaterialGet: no auth required, returns the shared material with attachment downloadUrl markers as 200", async () => {
  const app = await buildPublicApp({
    getPublicMaterial: async () => ({
      ok: true,
      value: {
        id: 10,
        title: "Lecture 1",
        description: "Intro",
        folder: "",
        attachments: [{ ...sampleAttachment, downloadUrl: "available" }],
      },
    }),
  });

  const res = await app.request("/public/materials/tok-abc");

  assert.equal(res.status, 200);
  const body = (await res.json()) as { attachments: Array<{ downloadUrl: string | null }> };
  assert.equal(body.attachments[0]?.downloadUrl, "available");
});

test("publicMaterialGet: an invalid/expired token surfaces 404 via the structured error code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildPublicApp({ getPublicMaterial: async () => ErrCode(MessageCode.MATERIAL_NOT_FOUND) });

  const res = await app.request("/public/materials/bad-token");

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "MATERIAL_NOT_FOUND");
});

test("publicMaterialDownload: attachment download streams bytes with caller-set headers via respond()'s binary descriptor", async () => {
  const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
  const app = await buildPublicApp({
    downloadPublicAttachment: async () => ({
      ok: true,
      value: { body: bytes, contentType: "application/pdf", contentDisposition: 'attachment; filename="x.pdf"', contentLength: "4" },
    }),
  });

  const res = await app.request("/public/materials/tok-abc/attachments/1/download");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/pdf");
  assert.equal(res.headers.get("content-disposition"), 'attachment; filename="x.pdf"');
  assert.equal(res.headers.get("cache-control"), "private, max-age=3600");
  const buf = new Uint8Array(await res.arrayBuffer());
  assert.deepEqual(Array.from(buf), Array.from(bytes));
});

// ── manifest sanity ──────────────────────────────────────────────────────────

test("materialContractManifest: 14 routes, assistant-only writes use [assistant], reads use the full authenticated role list", async () => {
  const { materialContractManifest } = await import("../src/Presentation/contracts/material/materialContracts");

  assert.equal(materialContractManifest.routes.length, 14);
  const readOps = new Set([
    "materialGetBySubjectGrouped", "materialGetBySubject", "materialGetAttachmentDownloadUrl", "materialGetById", "materialDownloadArchive",
  ]);
  for (const route of materialContractManifest.routes) {
    if (readOps.has(route.operationId)) {
      assert.deepEqual(route.security, {
        type: "bearer",
        roles: ["student", "assistant", "faculty_manager", "super_admin"],
      });
    } else {
      assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
    }
  }
});

test("publicMaterialContractManifest: 2 routes, unauthenticated", async () => {
  const { publicMaterialContractManifest } = await import("../src/Presentation/contracts/material/materialContracts");

  assert.equal(publicMaterialContractManifest.routes.length, 2);
  for (const route of publicMaterialContractManifest.routes) {
    assert.deepEqual(route.security, { type: "none" });
  }
});

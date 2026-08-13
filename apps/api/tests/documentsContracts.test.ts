import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IDocumentService } from "../src/Domain/services/documents/IDocumentService";
import type { IDocumentFolderService } from "../src/Domain/services/documents/IDocumentFolderService";
import type { IDocumentTemplateService } from "../src/Domain/services/documents/IDocumentTemplateService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";
import type { RealtimeTokenService } from "../src/Application/services/realtime/RealtimeTokenService";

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

/**
 * Stands in for the Ably-backed token service so tests never need a key or network. Overridable per
 * test, to cover the unconfigured-realtime path as well.
 */
function fakeRealtimeTokenService(
  issue: RealtimeTokenService["issueToken"] = async () => ({
    ok: true,
    value: { keyName: "test.key", timestamp: 1, nonce: "n", mac: "m" },
  }),
): RealtimeTokenService {
  return { issueToken: issue } as RealtimeTokenService;
}

async function buildDocumentApp(
  documentService: Partial<IDocumentService>,
  planFeatures: string[] = ["documents"],
  realtimeTokenService: RealtimeTokenService = fakeRealtimeTokenService(),
  templateService: Partial<IDocumentTemplateService> = {},
  transferService: unknown = undefined,
) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createDocumentRouter } = await import("../src/presentation/routes/documents/documentRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route(
    "/documents",
    createDocumentRouter(
      documentService as IDocumentService,
      undefined as never,
      realtimeTokenService,
      transferService as never,
      templateService as IDocumentTemplateService,
    ),
  );
  return app;
}

async function buildFolderApp(folderService: Partial<IDocumentFolderService>, planFeatures: string[] = ["documents"]) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createDocumentFolderRouter } = await import("../src/presentation/routes/documents/documentFolderRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route("/document-folders", createDocumentFolderRouter(folderService as IDocumentFolderService));
  return app;
}


/**
 * A real `TapizTransferService` with images stubbed out, so bulk-export tests exercise the actual
 * ZIP building rather than asserting against a mock of it. Image fetches return null (the "image
 * no longer available" path the exporter already tolerates), which keeps the archives small.
 */
async function realTransferService() {
  const { TapizTransferService } = await import("../src/Application/services/transfer/TapizTransferService");
  const images = { fetchBytes: async () => null } as never;
  const logger = { info() {}, warn() {}, error() {}, debug() {} } as never;
  return new TapizTransferService(images, logger);
}

const assistantToken = (sub = 7) => signToken({ sub, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: 1, email: "student@example.com", role: "student" });

const sampleDocument = {
  id: 1,
  title: "Skripta",
  subjectId: 5,
  folderId: null,
  ownerAssistantId: 7,
  content: { type: "doc" as const, content: [] },
  headerConfig: {},
  footerConfig: {},
  pageConfig: {},
  sortOrder: 100,
  permission: "owner" as const,
  editingByAssistantId: null,
  editingExpiresAt: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

const sampleTree = {
  subjectId: 5,
  mine: { folders: [], documents: [] },
  shared: { folders: [], documents: [] },
};

const sampleLease = {
  sessionId: "11111111-1111-4111-8111-111111111111",
  byAssistantId: 7,
  expiresAt: new Date("2026-01-01T00:10:00.000Z"),
};

const sampleFolder = {
  id: 3,
  subject_id: 5,
  parent_id: null,
  name: "Predavanja",
  assistant_id: 7,
  sort_order: 100,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

// --- tree ---

test("documentTree: returns the schema-valid subject tree as 200", async () => {
  const app = await buildDocumentApp({ getTree: async () => ({ ok: true, value: sampleTree }) });
  const res = await app.request("/documents/subject/5/tree", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), sampleTree);
});

test("documentTree: a non-numeric subjectId is rejected with 400 before reaching the service", async () => {
  const app = await buildDocumentApp({ getTree: async () => ({ ok: true, value: sampleTree }) });
  const res = await app.request("/documents/subject/not-a-number/tree", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 400);
});

// --- CRUD ---

test("documentCreate: a service Err surfaces with its mapped status code and code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildDocumentApp({ create: async () => ErrCode(MessageCode.SUBJECT_ACCESS_DENIED) });
  const res = await app.request("/documents", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Skripta", subjectId: 5 }),
  });
  assert.equal(res.status, 403);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SUBJECT_ACCESS_DENIED");
});

test("documentCreate: an assistant gets the created document as 201 with Date fields serialized", async () => {
  let received: unknown;
  const app = await buildDocumentApp({
    create: async (assistantId, dto) => {
      received = { assistantId, dto };
      return { ok: true, value: sampleDocument };
    },
  });
  const res = await app.request("/documents", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken(7)}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Skripta", subjectId: 5 }),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as { createdAt: string };
  assert.equal(body.createdAt, "2026-01-01T00:00:00.000Z");
  assert.deepEqual(received, { assistantId: 7, dto: { title: "Skripta", subjectId: 5 } });
});

test("documentGetById: a missing document maps to 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildDocumentApp({ getById: async () => ErrCode(MessageCode.DOCUMENT_NOT_FOUND) });
  const res = await app.request("/documents/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 404);
});

test("documentGetById: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildDocumentApp({
    getById: async () => ({ ok: true, value: { ...sampleDocument, id: "x" as never } }),
  });
  const res = await app.request("/documents/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 500);
});

test("documentUpdate: an empty body is rejected with 400 before reaching the service (refine guard)", async () => {
  const app = await buildDocumentApp({ update: async () => ({ ok: true, value: sampleDocument }) });
  const res = await app.request("/documents/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

test("documentUpdate: a title-only update returns 200", async () => {
  const app = await buildDocumentApp({
    update: async () => ({ ok: true, value: { ...sampleDocument, title: "Nova skripta" } }),
  });
  const res = await app.request("/documents/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Nova skripta" }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { title: string };
  assert.equal(body.title, "Nova skripta");
});

test("documentDelete: returns the legacy { ok: true } body", async () => {
  const app = await buildDocumentApp({ delete: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/documents/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("documentDuplicate: returns the duplicated document as 201", async () => {
  const app = await buildDocumentApp({
    duplicate: async () => ({ ok: true, value: { ...sampleDocument, id: 2, title: "Skripta (kopija)" } }),
  });
  const res = await app.request("/documents/1/duplicate", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; title: string };
  assert.equal(body.id, 2);
  assert.equal(body.title, "Skripta (kopija)");
});

test("documentMove: returns the moved document as 200", async () => {
  const app = await buildDocumentApp({
    move: async () => ({ ok: true, value: { ...sampleDocument, folderId: 9 } }),
  });
  const res = await app.request("/documents/1/move", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, folderId: 9 }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { folderId: number | null };
  assert.equal(body.folderId, 9);
});

// --- lease ---

test("documentAcquireLease: returns the schema-valid lease as 200 with expiresAt serialized", async () => {
  const app = await buildDocumentApp({ acquireLease: async () => ({ ok: true, value: sampleLease }) });
  const res = await app.request("/documents/1/lease", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: sampleLease.sessionId }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { expiresAt: string };
  assert.equal(body.expiresAt, "2026-01-01T00:10:00.000Z");
});

test("documentAcquireLease: a non-uuid sessionId is rejected with 400", async () => {
  const app = await buildDocumentApp({ acquireLease: async () => ({ ok: true, value: sampleLease }) });
  const res = await app.request("/documents/1/lease", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: "not-a-uuid" }),
  });
  assert.equal(res.status, 400);
});

test("documentRefreshLease: returns the refreshed lease as 200", async () => {
  const app = await buildDocumentApp({ refreshLease: async () => ({ ok: true, value: sampleLease }) });
  const res = await app.request("/documents/1/lease", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: sampleLease.sessionId }),
  });
  assert.equal(res.status, 200);
});

test("documentReleaseLease: returns the legacy { ok: true } body", async () => {
  const app = await buildDocumentApp({ releaseLease: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/documents/1/lease", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: sampleLease.sessionId }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

// --- realtime presence token ---

test("documentRealtimeToken: an assistant with document access gets a token as 200", async () => {
  const app = await buildDocumentApp({ getById: async () => ({ ok: true, value: sampleDocument }) });
  const res = await app.request("/documents/1/realtime-token", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  const body = await res.json() as { keyName: string };
  assert.equal(body.keyName, "test.key");
});

test("documentRealtimeToken: without a bearer token is rejected with 401", async () => {
  const app = await buildDocumentApp({ getById: async () => ({ ok: true, value: sampleDocument }) });
  const res = await app.request("/documents/1/realtime-token", { method: "POST" });
  assert.equal(res.status, 401);
});

/*
 * The token must never be issued for a document the caller cannot open: the Ably capability is
 * scoped to that one channel, so this check is the only thing keeping presence private.
 */
test("documentRealtimeToken: no access to the document means no token", async () => {
  const app = await buildDocumentApp({
    getById: async () => ({ ok: false, error: "Nemate pristup ovom dokumentu", statusCode: 403 }),
  });
  const res = await app.request("/documents/1/realtime-token", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 403);
});

test("documentRealtimeToken: an unconfigured realtime service surfaces as 500, not a crash", async () => {
  const app = await buildDocumentApp(
    { getById: async () => ({ ok: true, value: sampleDocument }) },
    ["documents"],
    fakeRealtimeTokenService(async () => ({
      ok: false, error: "Realtime nije konfigurisan", statusCode: 500,
    })),
  );
  const res = await app.request("/documents/1/realtime-token", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 500);
});

// --- shares ---

test("documentGetShares: returns the schema-valid share list as 200", async () => {
  const shares = [{ assistantId: 9, firstName: "Mila", lastName: "Milić", email: "mila@example.com", permission: "view" as const }];
  const app = await buildDocumentApp({ getShares: async () => ({ ok: true, value: shares }) });
  const res = await app.request("/documents/1/shares", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), shares);
});

test("documentShare: returns { ok: true } as 201", async () => {
  const app = await buildDocumentApp({ share: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/documents/1/shares", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: 9, permission: "view" }),
  });
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { ok: true });
});

test("documentUnshare: returns { ok: true } as 200", async () => {
  let received: unknown;
  const app = await buildDocumentApp({
    unshare: async (id, ownerId, targetAssistantId) => {
      received = { id, ownerId, targetAssistantId };
      return { ok: true, value: undefined };
    },
  });
  const res = await app.request("/documents/1/shares/9", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken(7)}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.deepEqual(received, { id: 1, ownerId: 7, targetAssistantId: 9 });
});

// --- folders ---

test("documentFolderCreate: without a bearer token is rejected with 401", async () => {
  const app = await buildFolderApp({ create: async () => ({ ok: true, value: sampleFolder }) });
  const res = await app.request("/document-folders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Predavanja", subjectId: 5 }),
  });
  assert.equal(res.status, 401);
});

test("documentFolderCreate: returns the raw (snake_case) folder model as 201", async () => {
  const app = await buildFolderApp({ create: async () => ({ ok: true, value: sampleFolder }) });
  const res = await app.request("/document-folders", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Predavanja", subjectId: 5 }),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as { subject_id: number; assistant_id: number };
  assert.equal(body.subject_id, 5);
  assert.equal(body.assistant_id, 7);
});

test("documentFolderUpdate: an empty body is rejected with 400 (refine guard)", async () => {
  const app = await buildFolderApp({ update: async () => ({ ok: true, value: sampleFolder }) });
  const res = await app.request("/document-folders/3", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

test("documentFolderMove: returns the moved folder as 200", async () => {
  const app = await buildFolderApp({
    move: async () => ({ ok: true, value: { ...sampleFolder, parent_id: 10 } }),
  });
  const res = await app.request("/document-folders/3/move", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, parentId: 10 }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { parent_id: number | null };
  assert.equal(body.parent_id, 10);
});

test("documentFolderDelete: returns the legacy { ok: true } body", async () => {
  const app = await buildFolderApp({ delete: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/document-folders/3", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("documentFolderShare: returns { ok: true } as 201", async () => {
  const app = await buildFolderApp({ share: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/document-folders/3/shares", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: 9, permission: "edit" }),
  });
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { ok: true });
});

test("documentFolderUnshare: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildFolderApp({ unshare: async () => Err("boom", 500) });
  const res = await app.request("/document-folders/3/shares/9", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 500);
});

// --- templates (faculty-scoped "save as template") ---

/** The default assistant token carries no faculty; templates need one. */
const facultyAssistantToken = (sub = 7, facultyId = 3) =>
  signToken({ sub, email: "assistant@example.com", role: "assistant", facultyId });

const sampleTemplate = {
  id: 11,
  name: "Zapisnik sa vežbi",
  description: null,
  createdByName: "Ana Anić",
  createdAt: "2026-07-29T10:00:00.000Z",
};

test("documentTemplateList: returns the caller's faculty templates as 200", async () => {
  let seenFacultyId: number | null = null;
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    list: async (facultyId) => {
      seenFacultyId = facultyId;
      return { ok: true, value: [sampleTemplate] };
    },
  });

  const res = await app.request("/documents/templates", {
    headers: { Authorization: `Bearer ${facultyAssistantToken(7, 42)}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), [sampleTemplate]);
  // Scope must come from the token, not from anything the caller could set.
  assert.equal(seenFacultyId, 42);
});

test("documentTemplateList: an assistant with no faculty is rejected with 400", async () => {
  let called = false;
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    list: async () => { called = true; return { ok: true, value: [] }; },
  });

  const res = await app.request("/documents/templates", {
    headers: { Authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
  assert.equal(called, false, "service must not run without a faculty scope");
});

test("documentTemplateList: without a bearer token is rejected with 401", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    list: async () => ({ ok: true, value: [] }),
  });
  const res = await app.request("/documents/templates");
  assert.equal(res.status, 401);
});

test("documentTemplateList: a student role is rejected with 403", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    list: async () => ({ ok: true, value: [] }),
  });
  const res = await app.request("/documents/templates", {
    headers: { Authorization: `Bearer ${studentToken()}` },
  });
  assert.equal(res.status, 403);
});

test("documentTemplateGet: returns the template body as 200", async () => {
  const detail = {
    ...sampleTemplate,
    content: { type: "doc" as const, content: [] },
    headerConfig: {},
    footerConfig: {},
    pageConfig: {},
  };
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    getById: async () => ({ ok: true, value: detail }),
  });

  const res = await app.request("/documents/templates/11", {
    headers: { Authorization: `Bearer ${facultyAssistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), detail);
});

test("documentTemplateGet: a template from another faculty surfaces as 404", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    // The repository scopes by faculty in the query, so a foreign template is simply absent.
    getById: async () => ({ ok: false, error: "Šablon nije pronađen", statusCode: 404 }),
  });

  const res = await app.request("/documents/templates/999", {
    headers: { Authorization: `Bearer ${facultyAssistantToken()}` },
  });

  assert.equal(res.status, 404);
});

test("documentTemplateCreate: a schema-valid body is created as 201", async () => {
  let seen: { assistantId: number; facultyId: number } | null = null;
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    createFromDocument: async (_dto, assistantId, facultyId) => {
      seen = { assistantId, facultyId };
      return { ok: true, value: sampleTemplate };
    },
  });

  const res = await app.request("/documents/templates", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${facultyAssistantToken(7, 42)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ documentId: 1, name: "Zapisnik sa vežbi" }),
  });

  assert.equal(res.status, 201);
  assert.deepEqual(seen, { assistantId: 7, facultyId: 42 });
});

test("documentTemplateCreate: an invalid body (empty name) is rejected with 400 before the service", async () => {
  let called = false;
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    createFromDocument: async () => { called = true; return { ok: true, value: sampleTemplate }; },
  });

  const res = await app.request("/documents/templates", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${facultyAssistantToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ documentId: 1, name: "" }),
  });

  assert.equal(res.status, 400);
  assert.equal(called, false);
});

test("documentTemplateCreate: a duplicate name surfaces as 409", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    createFromDocument: async () => ({
      ok: false, error: "Šablon sa tim nazivom već postoji", statusCode: 409,
    }),
  });

  const res = await app.request("/documents/templates", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${facultyAssistantToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ documentId: 1, name: "Zapisnik sa vežbi" }),
  });

  assert.equal(res.status, 409);
});

test("documentTemplateCreate: a document the caller cannot read surfaces as 403", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    // The service gates on read access to the source document, so a private colleague's document
    // cannot be turned into a faculty-wide template.
    createFromDocument: async () => ({
      ok: false, error: "Nemate pristup ovom dokumentu", statusCode: 403,
    }),
  });

  const res = await app.request("/documents/templates", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${facultyAssistantToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ documentId: 999, name: "Tuđi dokument" }),
  });

  assert.equal(res.status, 403);
});

test("documentTemplateUpdate: a schema-valid rename returns the updated template as 200", async () => {
  const renamed = { ...sampleTemplate, name: "Novi naziv" };
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    update: async () => ({ ok: true, value: renamed }),
  });

  const res = await app.request("/documents/templates/11", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${facultyAssistantToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: "Novi naziv" }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), renamed);
});

test("documentTemplateUpdate: an empty body is rejected with 400", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    update: async () => ({ ok: true, value: sampleTemplate }),
  });

  const res = await app.request("/documents/templates/11", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${facultyAssistantToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 400);
});

test("documentTemplateDelete: a scoped delete returns the preserved `{ ok: true }` body", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    remove: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/documents/templates/11", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${facultyAssistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("documentTemplateDelete: an unknown template surfaces as 404", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {
    remove: async () => ({ ok: false, error: "Šablon nije pronađen", statusCode: 404 }),
  });

  const res = await app.request("/documents/templates/999", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${facultyAssistantToken()}` },
  });

  assert.equal(res.status, 404);
});

test("documentTemplate routes: /templates is matched before /:id", async () => {
  /*
   * Guards the registration-order dependency in the manifest. If `/templates` were declared after
   * the `/:id` routes, Hono would route this request to `documentGetById` with id "templates",
   * which coerces to NaN and fails validation as a 400 instead of reaching the template service.
   */
  let templateServiceCalled = false;
  const app = await buildDocumentApp(
    { getById: async () => ({ ok: true, value: sampleDocument }) },
    ["documents"],
    fakeRealtimeTokenService(),
    { list: async () => { templateServiceCalled = true; return { ok: true, value: [] }; } },
  );

  const res = await app.request("/documents/templates", {
    headers: { Authorization: `Bearer ${facultyAssistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.ok(templateServiceCalled, "/templates must reach the template service, not documentGetById");
});


// --- bulk archive export (proposal #181) ---

const exportable = {
  title: "Skripta",
  subjectId: 5,
  content: { type: "doc", content: [] },
  headerConfig: {},
  footerConfig: {},
  pageConfig: {},
};

test("documentExportArchiveBulk: returns a ZIP containing one archive per requested id", async () => {
  const seen: number[] = [];
  const app = await buildDocumentApp(
    {
      loadForExport: async (id: number) => {
        seen.push(id);
        return { ok: true, value: { ...exportable, title: `Dokument ${id}` } };
      },
    },
    ["documents"],
    fakeRealtimeTokenService(),
    {},
    await realTransferService(),
  );

  const res = await app.request("/documents/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [1, 2, 3] }),
  });

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/zip");
  assert.deepEqual(seen, [1, 2, 3]);

  // Unzip the response and confirm it really holds three separate archives.
  const { unzipSync } = await import("fflate");
  const bytes = new Uint8Array(await res.arrayBuffer());
  const names = Object.keys(unzipSync(bytes));
  assert.equal(names.length, 3);
  assert.ok(names.every((n) => n.endsWith(".tapizdoc")), `unexpected entries: ${names.join(", ")}`);
});

test("documentExportArchiveBulk: duplicate titles are suffixed, not overwritten", async () => {
  const app = await buildDocumentApp(
    // Same title for every id: without de-duplication these would collapse to one ZIP entry.
    { loadForExport: async () => ({ ok: true, value: exportable }) },
    ["documents"],
    fakeRealtimeTokenService(),
    {},
    await realTransferService(),
  );

  const res = await app.request("/documents/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [1, 2, 3] }),
  });

  assert.equal(res.status, 200);
  const { unzipSync } = await import("fflate");
  const names = Object.keys(unzipSync(new Uint8Array(await res.arrayBuffer())));
  assert.equal(new Set(names).size, 3, `entries collided: ${names.join(", ")}`);
});

test("documentExportArchiveBulk: one inaccessible id fails the whole export", async () => {
  const app = await buildDocumentApp(
    {
      loadForExport: async (id: number) => (id === 2
        ? { ok: false, error: "Nemate pristup ovom dokumentu", statusCode: 403 }
        : { ok: true, value: exportable }),
    },
    ["documents"],
    fakeRealtimeTokenService(),
    {},
    await realTransferService(),
  );

  const res = await app.request("/documents/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [1, 2, 3] }),
  });

  // Not a partial ZIP: a short archive would look like success while omitting a document.
  assert.equal(res.status, 403);
});

test("documentExportArchiveBulk: an empty id list is rejected with 400", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {}, await realTransferService());
  const res = await app.request("/documents/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [] }),
  });
  assert.equal(res.status, 400);
});

test("documentExportArchiveBulk: duplicate ids are rejected with 400", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {}, await realTransferService());
  const res = await app.request("/documents/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [1, 1] }),
  });
  assert.equal(res.status, 400);
});

test("documentExportArchiveBulk: more than the cap is rejected with 400", async () => {
  const { MAX_BULK_EXPORT_ITEMS } = await import("../src/Application/services/transfer/tapizArchive");
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {}, await realTransferService());
  const res = await app.request("/documents/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: Array.from({ length: MAX_BULK_EXPORT_ITEMS + 1 }, (_, i) => i + 1) }),
  });
  assert.equal(res.status, 400);
});

test("documentExportArchiveBulk: without a bearer token is rejected with 401", async () => {
  const app = await buildDocumentApp({}, ["documents"], fakeRealtimeTokenService(), {}, await realTransferService());
  const res = await app.request("/documents/archive/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [1] }),
  });
  assert.equal(res.status, 401);
});

// --- manifest sanity ---

test("documentsContractManifest: 21 routes, assistant-only, 'documents' feature-gated", async () => {
  const { documentsContractManifest } = await import("../src/presentation/contracts/documents/documentsContracts");
  // 15 document routes + 5 faculty-template routes (#171) + bulk archive export (#181).
  assert.equal(documentsContractManifest.routes.length, 21);
  for (const route of documentsContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
    assert.deepEqual(route.requiredFeatures, ["documents"]);
  }
});

test("documentFoldersContractManifest: 6 routes, assistant-only, 'documents' feature-gated", async () => {
  const { documentFoldersContractManifest } = await import("../src/presentation/contracts/documents/documentFoldersContracts");
  assert.equal(documentFoldersContractManifest.routes.length, 6);
  for (const route of documentFoldersContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
    assert.deepEqual(route.requiredFeatures, ["documents"]);
  }
});

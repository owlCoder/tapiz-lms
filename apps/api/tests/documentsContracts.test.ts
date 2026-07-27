import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IDocumentService } from "../src/Domain/services/documents/IDocumentService";
import type { IDocumentFolderService } from "../src/Domain/services/documents/IDocumentFolderService";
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
) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createDocumentRouter } = await import("../src/Presentation/routes/documents/documentRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route(
    "/documents",
    createDocumentRouter(documentService as IDocumentService, undefined as never, realtimeTokenService),
  );
  return app;
}

async function buildFolderApp(folderService: Partial<IDocumentFolderService>, planFeatures: string[] = ["documents"]) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createDocumentFolderRouter } = await import("../src/Presentation/routes/documents/documentFolderRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route("/document-folders", createDocumentFolderRouter(folderService as IDocumentFolderService));
  return app;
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

// --- shared badge ---

test("documentUnseenCount: without a bearer token is rejected with 401", async () => {
  const app = await buildDocumentApp({ countUnseenShares: async () => ({ ok: true, value: { count: 0 } }) });
  const res = await app.request("/documents/shared/unseen-count");
  assert.equal(res.status, 401);
});

test("documentUnseenCount: a non-assistant role is rejected with 403", async () => {
  const app = await buildDocumentApp({ countUnseenShares: async () => ({ ok: true, value: { count: 0 } }) });
  const res = await app.request("/documents/shared/unseen-count", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });
  assert.equal(res.status, 403);
});

test("documentUnseenCount: missing 'documents' plan feature is rejected with 403", async () => {
  const app = await buildDocumentApp({ countUnseenShares: async () => ({ ok: true, value: { count: 2 } }) }, []);
  const res = await app.request("/documents/shared/unseen-count", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 403);
});

test("documentUnseenCount: an assistant gets the schema-valid count as 200", async () => {
  const app = await buildDocumentApp({ countUnseenShares: async () => ({ ok: true, value: { count: 3 } }) });
  const res = await app.request("/documents/shared/unseen-count", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { count: 3 });
});

test("documentMarkSharesSeen: returns the legacy { ok: true } body", async () => {
  const app = await buildDocumentApp({ markSharesSeen: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/documents/shared/seen", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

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

// --- manifest sanity ---

test("documentsContractManifest: 16 routes, assistant-only, 'documents' feature-gated", async () => {
  const { documentsContractManifest } = await import("../src/Presentation/contracts/documents/documentsContracts");
  assert.equal(documentsContractManifest.routes.length, 16);
  for (const route of documentsContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
    assert.deepEqual(route.requiredFeatures, ["documents"]);
  }
});

test("documentFoldersContractManifest: 6 routes, assistant-only, 'documents' feature-gated", async () => {
  const { documentFoldersContractManifest } = await import("../src/Presentation/contracts/documents/documentFoldersContracts");
  assert.equal(documentFoldersContractManifest.routes.length, 6);
  for (const route of documentFoldersContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
    assert.deepEqual(route.requiredFeatures, ["documents"]);
  }
});

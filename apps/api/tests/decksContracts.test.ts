import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IDeckService } from "../src/Domain/services/decks/IDeckService";
import type { IDeckFolderService } from "../src/Domain/services/decks/IDeckFolderService";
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

async function buildDeckApp(
  deckService: Partial<IDeckService>,
  planFeatures: string[] = ["decks"],
  realtimeTokenService: RealtimeTokenService = fakeRealtimeTokenService(),
  transferService: unknown = undefined,
) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createDeckRouter } = await import("../src/presentation/routes/decks/deckRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route(
    "/decks",
    createDeckRouter(
      deckService as IDeckService,
      undefined as never,
      undefined as never,
      transferService as never,
      realtimeTokenService,
    ),
  );
  return app;
}

async function buildFolderApp(folderService: Partial<IDeckFolderService>, planFeatures: string[] = ["decks"]) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createDeckFolderRouter } = await import("../src/presentation/routes/decks/deckFolderRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route("/deck-folders", createDeckFolderRouter(folderService as IDeckFolderService));
  return app;
}


/** Real transfer service with images stubbed; see the documents test for the rationale. */
async function realTransferService() {
  const { TapizTransferService } = await import("../src/Application/services/transfer/TapizTransferService");
  return new TapizTransferService({ fetchBytes: async () => null } as never,
    { info() {}, warn() {}, error() {}, debug() {} } as never);
}

const assistantToken = (sub = 7) => signToken({ sub, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: 1, email: "student@example.com", role: "student" });

const FILE_ID = "3f8a1e2c-1b4d-4c9a-9f2e-7a6b5c4d3e2f";
const SESSION_ID = "11111111-1111-4111-8111-111111111111";

const sampleDeck = {
  id: 1,
  title: "Uvod u algoritme",
  subjectId: 5,
  folderId: null,
  ownerAssistantId: 7,
  slides: { version: 1, slides: [] },
  deckConfig: {},
  sortOrder: 100,
  permission: "owner" as const,
  editingByAssistantId: null,
  editingExpiresAt: null,
  // Owner lock state — required by `deckResponse`, so omitting it makes `respond()` reject the
  // payload as a 500 rather than sending a malformed 200/201.
  locked: false,
  lockedAt: null,
  lockedByAssistantId: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

const sampleTree = {
  subjectId: 5,
  mine: { folders: [], decks: [] },
  shared: { folders: [], decks: [] },
};

const sampleLease = {
  sessionId: SESSION_ID,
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

/** Minimal valid element — every geometry field the schema requires. */
const element = (over: Record<string, unknown> = {}) => ({
  id: "e1", x: 10, y: 10, w: 100, h: 50, rotation: 0, z: 0, ...over,
});

const deckBody = (elements: unknown[]) => ({
  version: 1,
  slides: [{ id: "s1", elements }],
});

// --- tree ---

test("deckTree: returns the schema-valid subject tree as 200", async () => {
  const app = await buildDeckApp({ getTree: async () => ({ ok: true, value: sampleTree }) });
  const res = await app.request("/decks/subject/5/tree", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), sampleTree);
});

test("deckTree: a non-numeric subjectId is rejected with 400 before reaching the service", async () => {
  const app = await buildDeckApp({ getTree: async () => ({ ok: true, value: sampleTree }) });
  const res = await app.request("/decks/subject/not-a-number/tree", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 400);
});

test("deckTree: a node carries slideCount so the tree never loads slide bodies", async () => {
  const tree = {
    ...sampleTree,
    mine: {
      folders: [],
      decks: [{
        id: 1, title: "Uvod", folderId: null, ownerAssistantId: 7, sortOrder: 100,
        permission: "owner" as const, sharedByAssistantId: null, slideCount: 12,
        themeId: "mint-signal", locked: false, editingByAssistantId: null,
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }],
    },
  };
  const app = await buildDeckApp({ getTree: async () => ({ ok: true, value: tree }) });
  const res = await app.request("/decks/subject/5/tree", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { mine: { decks: { slideCount: number }[] } };
  assert.equal(body.mine.decks[0].slideCount, 12);
});

test("deckTree: a node carries the live lease holder so the list can flag decks being edited", async () => {
  const tree = {
    ...sampleTree,
    shared: {
      folders: [],
      decks: [{
        id: 2, title: "Nedelja 2", folderId: null, ownerAssistantId: 7, sortOrder: 100,
        permission: "subject" as const, sharedByAssistantId: null, slideCount: 4,
        themeId: null, locked: false, editingByAssistantId: 9,
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }],
    },
  };
  const app = await buildDeckApp({ getTree: async () => ({ ok: true, value: tree }) });
  const res = await app.request("/decks/subject/5/tree", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { shared: { decks: { editingByAssistantId: number | null }[] } };
  /*
   * Expiry is decided in SQL (`CASE WHEN editing_expires_at > now()`), so the contract only ever
   * carries a live holder. This asserts the field survives serialization; the null case is the
   * "nobody is editing" signal the UI keys off.
   */
  assert.equal(body.shared.decks[0].editingByAssistantId, 9);
});

// --- CRUD ---

test("deckCreate: a service Err surfaces with its mapped status code and code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildDeckApp({ create: async () => ErrCode(MessageCode.SUBJECT_ACCESS_DENIED) });
  const res = await app.request("/decks", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Uvod", subjectId: 5 }),
  });
  assert.equal(res.status, 403);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SUBJECT_ACCESS_DENIED");
});

test("deckCreate: an assistant gets the created deck as 201 with Date fields serialized", async () => {
  let received: unknown;
  const app = await buildDeckApp({
    create: async (assistantId, dto) => {
      received = { assistantId, dto };
      return { ok: true, value: sampleDeck };
    },
  });
  const res = await app.request("/decks", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken(7)}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Uvod u algoritme", subjectId: 5 }),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as { createdAt: string };
  assert.equal(body.createdAt, "2026-01-01T00:00:00.000Z");
  assert.deepEqual(received, { assistantId: 7, dto: { title: "Uvod u algoritme", subjectId: 5 } });
});

test("deckGetById: a missing deck maps to 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildDeckApp({ getById: async () => ErrCode(MessageCode.DECK_NOT_FOUND) });
  const res = await app.request("/decks/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 404);
});

test("deckGetById: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildDeckApp({
    getById: async () => ({ ok: true, value: { ...sampleDeck, id: "x" as never } }),
  });
  const res = await app.request("/decks/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 500);
});

test("deckUpdate: an empty body is rejected with 400 before reaching the service (refine guard)", async () => {
  const app = await buildDeckApp({ update: async () => ({ ok: true, value: sampleDeck }) });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

test("deckUpdate: a title-only update returns 200", async () => {
  const app = await buildDeckApp({
    update: async () => ({ ok: true, value: { ...sampleDeck, title: "Novi naslov" } }),
  });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Novi naslov" }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { title: string };
  assert.equal(body.title, "Novi naslov");
});

test("deckUpdate: a valid slide body reaches the service", async () => {
  let received: unknown;
  const app = await buildDeckApp({
    update: async (_id, _assistantId, dto) => {
      received = dto.slides;
      return { ok: true, value: sampleDeck };
    },
  });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      slides: deckBody([
        element({ type: "text", content: { type: "doc", content: [] } }),
        element({ id: "e2", type: "image", fileId: FILE_ID }),
      ]),
      editingSessionId: SESSION_ID,
    }),
  });
  assert.equal(res.status, 200);
  assert.ok(received, "service received the slide body");
});

test("deckUpdate: a lease conflict surfaces as 409", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildDeckApp({ update: async () => ErrCode(MessageCode.LEASE_EXPIRED) });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ slides: deckBody([]), editingSessionId: SESSION_ID }),
  });
  assert.equal(res.status, 409);
});

// --- deck content validation (the rules documents does not have) ---

test("deckUpdate: a data: URL as an image fileId is rejected with 400", async () => {
  const app = await buildDeckApp({ update: async () => ({ ok: true, value: sampleDeck }) });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      slides: deckBody([element({ type: "image", fileId: "data:image/png;base64,iVBORw0KGgo=" })]),
      editingSessionId: SESSION_ID,
    }),
  });
  assert.equal(res.status, 400);
});

test("deckUpdate: a base64 blob smuggled alongside a valid fileId is rejected with 400", async () => {
  const app = await buildDeckApp({ update: async () => ({ ok: true, value: sampleDeck }) });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      slides: deckBody([element({ type: "image", fileId: FILE_ID, blob: "AAAA" })]),
      editingSessionId: SESSION_ID,
    }),
  });
  assert.equal(res.status, 400);
});

test("deckUpdate: a data: URL in a slide background is rejected with 400", async () => {
  const app = await buildDeckApp({ update: async () => ({ ok: true, value: sampleDeck }) });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      slides: {
        version: 1,
        slides: [{ id: "s1", background: { type: "image", fileId: "data:image/png;base64,AAAA" }, elements: [] }],
      },
      editingSessionId: SESSION_ID,
    }),
  });
  assert.equal(res.status, 400);
});

test("deckUpdate: a CSS function as a color is rejected with 400", async () => {
  const app = await buildDeckApp({ update: async () => ({ ok: true, value: sampleDeck }) });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      slides: deckBody([element({ type: "shape", shape: "rect", fill: "url(evil)" })]),
      editingSessionId: SESSION_ID,
    }),
  });
  assert.equal(res.status, 400);
});

test("deckUpdate: an unknown element type is rejected with 400", async () => {
  const app = await buildDeckApp({ update: async () => ({ ok: true, value: sampleDeck }) });
  const res = await app.request("/decks/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      slides: deckBody([element({ type: "video", src: "http://example.com/x.mp4" })]),
      editingSessionId: SESSION_ID,
    }),
  });
  assert.equal(res.status, 400);
});

// --- remaining CRUD ---

test("deckDelete: returns the { ok: true } ack body", async () => {
  const app = await buildDeckApp({ delete: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/decks/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("deckDuplicate: returns the duplicated deck as 201", async () => {
  const app = await buildDeckApp({
    duplicate: async () => ({ ok: true, value: { ...sampleDeck, id: 2, title: "Uvod u algoritme (kopija)" } }),
  });
  const res = await app.request("/decks/1/duplicate", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; title: string };
  assert.equal(body.id, 2);
  assert.equal(body.title, "Uvod u algoritme (kopija)");
});

test("deckMove: returns the moved deck as 200", async () => {
  const app = await buildDeckApp({
    move: async () => ({ ok: true, value: { ...sampleDeck, folderId: 9 } }),
  });
  const res = await app.request("/decks/1/move", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, folderId: 9 }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { folderId: number | null };
  assert.equal(body.folderId, 9);
});

// --- lease ---

test("deckAcquireLease: returns the schema-valid lease as 200 with expiresAt serialized", async () => {
  const app = await buildDeckApp({ acquireLease: async () => ({ ok: true, value: sampleLease }) });
  const res = await app.request("/decks/1/lease", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: SESSION_ID }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { expiresAt: string };
  assert.equal(body.expiresAt, "2026-01-01T00:10:00.000Z");
});

test("deckAcquireLease: a non-uuid sessionId is rejected with 400", async () => {
  const app = await buildDeckApp({ acquireLease: async () => ({ ok: true, value: sampleLease }) });
  const res = await app.request("/decks/1/lease", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: "not-a-uuid" }),
  });
  assert.equal(res.status, 400);
});

test("deckAcquireLease: a deck held by another assistant surfaces as 409", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildDeckApp({ acquireLease: async () => ErrCode(MessageCode.DECK_BEING_EDITED) });
  const res = await app.request("/decks/1/lease", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: SESSION_ID }),
  });
  assert.equal(res.status, 409);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "DECK_BEING_EDITED");
});

test("deckRefreshLease: returns the refreshed lease as 200", async () => {
  const app = await buildDeckApp({ refreshLease: async () => ({ ok: true, value: sampleLease }) });
  const res = await app.request("/decks/1/lease", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: SESSION_ID }),
  });
  assert.equal(res.status, 200);
});

test("deckReleaseLease: returns the { ok: true } ack body", async () => {
  const app = await buildDeckApp({ releaseLease: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/decks/1/lease", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: SESSION_ID }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

// --- shares ---

test("deckGetShares: returns the schema-valid share list as 200", async () => {
  const shares = [{ assistantId: 9, firstName: "Mila", lastName: "Milić", email: "mila@example.com", permission: "view" as const }];
  const app = await buildDeckApp({ getShares: async () => ({ ok: true, value: shares }) });
  const res = await app.request("/decks/1/shares", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), shares);
});

test("deckShare: returns { ok: true } as 201", async () => {
  const app = await buildDeckApp({ share: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/decks/1/shares", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: 9, permission: "view" }),
  });
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { ok: true });
});

test("deckUnshare: returns { ok: true } as 200", async () => {
  let received: unknown;
  const app = await buildDeckApp({
    unshare: async (id, ownerId, targetAssistantId) => {
      received = { id, ownerId, targetAssistantId };
      return { ok: true, value: undefined };
    },
  });
  const res = await app.request("/decks/1/shares/9", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken(7)}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.deepEqual(received, { id: 1, ownerId: 7, targetAssistantId: 9 });
});

// --- folders ---

test("deckFolderCreate: without a bearer token is rejected with 401", async () => {
  const app = await buildFolderApp({ create: async () => ({ ok: true, value: sampleFolder }) });
  const res = await app.request("/deck-folders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Predavanja", subjectId: 5 }),
  });
  assert.equal(res.status, 401);
});

test("deckFolderCreate: returns the raw (snake_case) folder model as 201", async () => {
  const app = await buildFolderApp({ create: async () => ({ ok: true, value: sampleFolder }) });
  const res = await app.request("/deck-folders", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Predavanja", subjectId: 5 }),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as { subject_id: number; assistant_id: number };
  assert.equal(body.subject_id, 5);
  assert.equal(body.assistant_id, 7);
});

test("deckFolderUpdate: an empty body is rejected with 400 (refine guard)", async () => {
  const app = await buildFolderApp({ update: async () => ({ ok: true, value: sampleFolder }) });
  const res = await app.request("/deck-folders/3", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

test("deckFolderMove: returns the moved folder as 200", async () => {
  const app = await buildFolderApp({
    move: async () => ({ ok: true, value: { ...sampleFolder, parent_id: 10 } }),
  });
  const res = await app.request("/deck-folders/3/move", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, parentId: 10 }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { parent_id: number | null };
  assert.equal(body.parent_id, 10);
});

test("deckFolderDelete: returns the { ok: true } ack body", async () => {
  const app = await buildFolderApp({ delete: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/deck-folders/3", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("deckFolderShare: returns { ok: true } as 201", async () => {
  const app = await buildFolderApp({ share: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/deck-folders/3/shares", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: 9, permission: "edit" }),
  });
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { ok: true });
});

test("deckFolderUnshare: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildFolderApp({ unshare: async () => Err("boom", 500) });
  const res = await app.request("/deck-folders/3/shares/9", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 500);
});

// --- manifest sanity ---

// --- bulk archive export (proposal #181) ---

const exportableDeck = {
  title: "Predavanje",
  subjectId: 5,
  content: { slides: [] },
  deckConfig: {},
};

test("deckExportArchiveBulk: returns a ZIP containing one archive per requested id", async () => {
  const seen: number[] = [];
  const app = await buildDeckApp(
    {
      loadForArchive: async (id: number) => {
        seen.push(id);
        return { ok: true, value: { ...exportableDeck, title: `Prezentacija ${id}` } };
      },
    },
    ["decks"],
    fakeRealtimeTokenService(),
    await realTransferService(),
  );

  const res = await app.request("/decks/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [4, 5] }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(seen, [4, 5]);

  const { unzipSync } = await import("fflate");
  const names = Object.keys(unzipSync(new Uint8Array(await res.arrayBuffer())));
  assert.equal(names.length, 2);
  assert.ok(names.every((n) => n.endsWith(".tapizdeck")), `unexpected entries: ${names.join(", ")}`);
});

test("deckExportArchiveBulk: one inaccessible id fails the whole export", async () => {
  const app = await buildDeckApp(
    {
      loadForArchive: async (id: number) => (id === 5
        ? { ok: false, error: "Nemate pristup ovoj prezentaciji", statusCode: 403 }
        : { ok: true, value: exportableDeck }),
    },
    ["decks"],
    fakeRealtimeTokenService(),
    await realTransferService(),
  );

  const res = await app.request("/decks/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [4, 5] }),
  });

  assert.equal(res.status, 403);
});

test("deckExportArchiveBulk: an empty id list is rejected with 400", async () => {
  const app = await buildDeckApp({}, ["decks"], fakeRealtimeTokenService(), await realTransferService());
  const res = await app.request("/decks/archive/bulk", {
    method: "POST",
    headers: { Authorization: `Bearer ${assistantToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [] }),
  });
  assert.equal(res.status, 400);
});

test("deckExportArchiveBulk: without a bearer token is rejected with 401", async () => {
  const app = await buildDeckApp({}, ["decks"], fakeRealtimeTokenService(), await realTransferService());
  const res = await app.request("/decks/archive/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [1] }),
  });
  assert.equal(res.status, 401);
});

test("decksContractManifest: 17 routes, assistant-only, 'decks' feature-gated, typescript-only", async () => {
  const { decksContractManifest } = await import("../src/presentation/contracts/decks/decksContracts");
  // setLock + exportPdf came with deck locking / PDF export; the two "shared with me" badge
  // routes were dropped when subject membership started granting edit outright. realtimeToken
  // came with deck presence, mirroring the document one.
  // 17 deck routes + bulk archive export (#181).
  assert.equal(decksContractManifest.routes.length, 18);
  for (const route of decksContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
    assert.deepEqual(route.requiredFeatures, ["decks"]);
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});

test("deckFoldersContractManifest: 6 routes, assistant-only, 'decks' feature-gated, typescript-only", async () => {
  const { deckFoldersContractManifest } = await import("../src/presentation/contracts/decks/deckFoldersContracts");
  assert.equal(deckFoldersContractManifest.routes.length, 6);
  for (const route of deckFoldersContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
    assert.deepEqual(route.requiredFeatures, ["decks"]);
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});

// --- presence ---

test("deckRealtimeToken: an assistant with deck access gets a token as 200", async () => {
  const app = await buildDeckApp({ getById: async () => ({ ok: true, value: sampleDeck }) });
  const res = await app.request("/decks/1/realtime-token", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 200);
  const body = await res.json() as { keyName: string };
  assert.equal(body.keyName, "test.key");
});

test("deckRealtimeToken: without a bearer token is rejected with 401", async () => {
  const app = await buildDeckApp({ getById: async () => ({ ok: true, value: sampleDeck }) });
  const res = await app.request("/decks/1/realtime-token", { method: "POST" });
  assert.equal(res.status, 401);
});

/*
 * The token must never be issued for a deck the caller cannot open: the Ably capability is scoped
 * to that one channel, so this check is the only thing keeping presence private.
 */
test("deckRealtimeToken: no access to the deck means no token", async () => {
  let issued = false;
  const app = await buildDeckApp(
    { getById: async () => ({ ok: false, error: "Nema pristupa", statusCode: 403 }) },
    ["decks"],
    fakeRealtimeTokenService(async () => {
      issued = true;
      return { ok: true, value: { keyName: "test.key", timestamp: 1, nonce: "n", mac: "m" } };
    }),
  );
  const res = await app.request("/decks/1/realtime-token", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 403);
  assert.equal(issued, false, "a token must not be minted for a deck the caller cannot open");
});

test("deckRealtimeToken: unconfigured realtime surfaces as 500, not a broken token", async () => {
  const app = await buildDeckApp(
    { getById: async () => ({ ok: true, value: sampleDeck }) },
    ["decks"],
    fakeRealtimeTokenService(async () => ({
      ok: false, error: "Realtime nije konfigurisan", statusCode: 500,
    })),
  );
  const res = await app.request("/decks/1/realtime-token", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(res.status, 500);
});

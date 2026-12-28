import { test } from "node:test";
import assert from "node:assert/strict";

import { DocumentService } from "../src/Application/services/documents/DocumentService";
import { DocumentContentGateway } from "../src/Application/services/documents/DocumentContentGateway";
import { DocumentContentGcService } from "../src/Application/services/documents/DocumentContentGcService";
import type { Document } from "../src/Domain/models/documents/Document";
import type { IDocumentRepository } from "../src/Domain/repositories/document/IDocumentRepository";
import type { IDocumentContentStore, StoredDocumentContent } from "../src/Domain/ports/IDocumentContentStore";
import type { TiptapDoc } from "../src/Domain/dto/documents/TiptapContent";
import { Ok } from "../src/shared/result";

const OWNER = 7;
const SESSION = "6f1c2a3e-1111-4c2b-9d3e-000000000001";
const EMPTY: TiptapDoc = { type: "doc", content: [] };
const body = (text: string): TiptapDoc => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
const silent = { info() {}, warn() {}, error() {} };

/** One document row with the same guards the SQL applies: version always, lease when a session is given. */
function fakeRepo(row: Document): IDocumentRepository {
  const repo = {
    findById: async (id: number) => Ok(id === row.id ? { ...row } : null),
    findDocumentShare: async () => Ok(null),
    findFolderShareForDocument: async () => Ok(null),
    updateFields: async () => Ok({ ...row }),
    delete: async () => Ok(undefined),
    updateContent: async (_id: number, p: { expectedVersion: number; sessionId: string | null; content: TiptapDoc; pointer: StoredDocumentContent | null }) => {
      if (row.content_version !== p.expectedVersion) return Ok(null);
      if (p.sessionId !== null && row.editing_session_id !== p.sessionId) return Ok(null);
      Object.assign(row, {
        content: p.content,
        content_file_id: p.pointer?.fileId ?? null,
        content_scope: p.pointer?.scope ?? null,
        content_bytes: p.pointer?.bytes ?? null,
        content_version: p.expectedVersion + 1,
      });
      return Ok({ ...row });
    },
    findReferencedContentFileIds: async (ids: string[]) => Ok(ids.filter((id) => id === row.content_file_id)),
  };
  return repo as unknown as IDocumentRepository;
}

function fakeStore(opts: { failPut?: boolean; failList?: boolean } = {}) {
  const objects = new Map<string, { body: TiptapDoc; createdAt: Date }>();
  const deleted: string[] = [];
  let next = 0;
  const store: IDocumentContentStore = {
    enabled: true,
    async put({ content }) {
      if (opts.failPut) throw new Error("storage down");
      const fileId = `f${++next}`;
      objects.set(fileId, { body: content, createdAt: new Date() });
      return { fileId, scope: "lms/faculty:1/subject:5", bytes: JSON.stringify(content).length };
    },
    async get(_scope, fileId) {
      const found = objects.get(fileId);
      if (!found) throw new Error("missing");
      return found.body;
    },
    async delete(_scope, fileId) { deleted.push(fileId); objects.delete(fileId); },
    async listAll() {
      if (opts.failList) throw new Error("storage down");
      return { items: [...objects].map(([fileId, o]) => ({ fileId, createdAt: o.createdAt })), nextCursor: null };
    },
    async deleteAnywhere(fileId) { deleted.push(fileId); objects.delete(fileId); },
  };
  return { store, objects, deleted };
}

function makeRow(overrides: Partial<Document> = {}): Document {
  return {
    id: 1, title: "Skripta", subject_id: 5, folder_id: null, owner_assistant_id: OWNER,
    content: EMPTY, content_file_id: null, content_scope: null, content_version: 0, content_bytes: null,
    header_config: {}, footer_config: {}, page_config: {}, sort_order: 100,
    editing_session_id: SESSION, editing_by_assistant_id: OWNER, editing_expires_at: new Date(Date.now() + 60_000),
    createdAt: new Date(), updatedAt: new Date(),
    ...overrides,
  } as Document;
}

function service(row: Document, store: IDocumentContentStore) {
  return new DocumentService(fakeRepo(row), {} as never, {} as never, new DocumentContentGateway(store, silent));
}

test("a save writes a new storage object, swaps the pointer and deletes the replaced one", async () => {
  const { store, objects, deleted } = fakeStore();
  const row = makeRow();
  const svc = service(row, store);

  const first = await svc.update(1, OWNER, { content: body("prva"), editingSessionId: SESSION, baseContentVersion: 0 });
  assert.ok(first.ok);
  assert.equal(first.value.contentVersion, 1);
  assert.deepEqual(row.content, EMPTY, "the row keeps only the pointer");
  const firstFile = row.content_file_id;

  const second = await svc.update(1, OWNER, { content: body("druga"), editingSessionId: SESSION, baseContentVersion: 1 });
  assert.ok(second.ok);
  assert.deepEqual(deleted, [firstFile]);
  assert.equal(objects.size, 1);

  const read = await svc.getById(1, OWNER);
  assert.ok(read.ok);
  assert.deepEqual(read.value.content, body("druga"));
});

test("a stale baseContentVersion is a conflict and uploads nothing", async () => {
  const { store, objects } = fakeStore();
  const svc = service(makeRow({ content_version: 4 }), store);

  const result = await svc.update(1, OWNER, { content: body("x"), editingSessionId: SESSION, baseContentVersion: 3 });
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.error.code, "DOCUMENT_CONTENT_CONFLICT");
  assert.equal(result.statusCode, 409);
  assert.equal(objects.size, 0);
});

test("a body write without baseContentVersion is rejected before anything is stored", async () => {
  const { store, objects } = fakeStore();
  const row = makeRow({ content_version: 4 });
  const result = await service(row, store).update(1, OWNER, { content: body("x"), editingSessionId: SESSION });
  assert.equal(!result.ok && result.error.code, "VALIDATION_ERROR");
  assert.equal(row.content_version, 4);
  assert.equal(objects.size, 0);
});

test("a lost lease discards the object uploaded for the rejected save", async () => {
  const { store, objects, deleted } = fakeStore();
  const svc = service(makeRow({ editing_session_id: "someone-else" }), store);

  const result = await svc.update(1, OWNER, { content: body("x"), editingSessionId: SESSION, baseContentVersion: 0 });
  assert.equal(!result.ok && result.error.code, "LEASE_EXPIRED");
  assert.equal(deleted.length, 1);
  assert.equal(objects.size, 0);
});

test("when storage cannot take a write the save is kept inline instead of failing", async () => {
  // The current body is still readable; one that is not stays untouched (fileStorageSwitch.test.ts).
  const { store, objects } = fakeStore({ failPut: true });
  objects.set("old", { body: body("staro"), createdAt: new Date() });
  const row = makeRow({ content_file_id: "old", content_scope: "lms/faculty:1/subject:5" });
  const svc = service(row, store);

  const result = await svc.update(1, OWNER, { content: body("offline"), editingSessionId: SESSION, baseContentVersion: 0 });
  assert.ok(result.ok);
  assert.deepEqual(row.content, body("offline"));
  assert.equal(row.content_file_id, null);
});

test("content GC deletes only old objects no document points at, and dry run deletes nothing", async () => {
  const { store, objects } = fakeStore();
  const row = makeRow();
  const svc = service(row, store);
  await svc.update(1, OWNER, { content: body("aktuelno"), editingSessionId: SESSION, baseContentVersion: 0 });
  const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  objects.set("orphan", { body: EMPTY, createdAt: old });
  objects.set("fresh-orphan", { body: EMPTY, createdAt: new Date() });
  objects.get(row.content_file_id!)!.createdAt = old;

  const gc = new DocumentContentGcService(fakeRepo(row), store, silent);
  const dry = await gc.run({ dryRun: true });
  assert.equal(dry.orphansFound, 1);
  assert.equal(objects.has("orphan"), true);

  const real = await gc.run({ dryRun: false });
  assert.equal(real.orphansDeleted, 1);
  assert.equal(real.done, true);
  assert.equal(real.failures, 0);
  assert.deepEqual([...objects.keys()].sort(), ["f1", "fresh-orphan"]);
});

test("content GC reports an unreachable storage as a failure, not a clean sweep", async () => {
  const { store } = fakeStore({ failList: true });
  const gc = new DocumentContentGcService(fakeRepo(makeRow()), store, silent);
  const report = await gc.run({ dryRun: false, cursor: "2026-10-20T10:00:00.000Z" });
  assert.equal(report.failures, 1);
  assert.equal(report.done, false);
  assert.equal(report.nextCursor, "2026-10-20T10:00:00.000Z", "the same page is retried");
});

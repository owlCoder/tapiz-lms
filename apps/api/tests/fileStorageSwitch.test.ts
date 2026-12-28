import { test } from "node:test";
import assert from "node:assert/strict";

import { DocumentService } from "../src/Application/services/documents/DocumentService";
import { DocumentContentGateway } from "../src/Application/services/documents/DocumentContentGateway";
import { MaterialAttachmentService } from "../src/Application/services/material/MaterialAttachmentService";
import { FileStorageDisabledError, StorageFileNotFoundError } from "../src/Domain/ports/fileStorageErrors";
import { isFileStorageEnabled } from "../src/shared/fileStorage";
import { MessageCode } from "../src/shared/errorCode";
import { Ok } from "../src/shared/result";
import type { Document } from "../src/Domain/models/documents/Document";
import type { IDocumentContentStore } from "../src/Domain/ports/IDocumentContentStore";
import type { TiptapDoc } from "../src/Domain/dto/documents/TiptapContent";

const OWNER = 7;
const SESSION = "6f1c2a3e-1111-4c2b-9d3e-000000000001";
const EMPTY: TiptapDoc = { type: "doc", content: [] };
const silent = { info() {}, warn() {}, error() {} };

// The storage service reaches the cache, whose config refuses to load without a secret.
process.env.JWT_SECRET ??= "test-secret";

test("file storage is on only when FILE_STORAGE_ENABLED is exactly true", () => {
  const before = process.env.FILE_STORAGE_ENABLED;
  try {
    for (const value of [undefined, "", "false", "1", "TRUE"]) {
      if (value === undefined) delete process.env.FILE_STORAGE_ENABLED;
      else process.env.FILE_STORAGE_ENABLED = value;
      assert.equal(isFileStorageEnabled(), false, String(value));
    }
    process.env.FILE_STORAGE_ENABLED = "true";
    assert.equal(isFileStorageEnabled(), true);
  } finally {
    if (before === undefined) delete process.env.FILE_STORAGE_ENABLED;
    else process.env.FILE_STORAGE_ENABLED = before;
  }
});

test("switched off, the file storage touches neither the database nor the bucket", async () => {
  const { FileStorageService } = await import("../src/Application/services/storage/FileStorageService");
  const untouched = new Proxy({}, { get: (_target, name) => () => assert.fail(`called ${String(name)}`) });
  const storage = new FileStorageService(untouched as never, untouched as never, untouched as never, null, silent);
  assert.equal(storage.disabled, true);
  await assert.rejects(storage.upload("a.txt", "text/plain", Buffer.from("a"), "lms", "test"), FileStorageDisabledError);
  await assert.rejects(storage.delete("f1", "lms"), FileStorageDisabledError);
  await assert.rejects(storage.download("f1", "lms"), FileStorageDisabledError);
  await assert.rejects(storage.getDownloadUrl("f1", "lms"), FileStorageDisabledError);
  await assert.rejects(storage.list("lms"), FileStorageDisabledError);
});

/** A document whose body lives only in storage, and a repository that records every change. */
function storedDocument(store: Partial<IDocumentContentStore> & { enabled: boolean }) {
  const row = {
    id: 1, title: "Skripta", subject_id: 5, folder_id: null, owner_assistant_id: OWNER,
    content: EMPTY, content_file_id: "f1", content_scope: "lms/subject:5", content_version: 3, content_bytes: 10,
    header_config: {}, footer_config: {}, page_config: {}, sort_order: 100,
    editing_session_id: SESSION, createdAt: new Date(), updatedAt: new Date(),
  } as unknown as Document;
  const writes: string[] = [];
  const record = (name: string) => async () => { writes.push(name); return Ok({ ...row }); };
  const repo = {
    findById: async () => Ok({ ...row }),
    updateFields: record("updateFields"),
    updateContent: record("updateContent"),
    move: record("move"),
    delete: record("delete"),
  };
  const gateway = new DocumentContentGateway(store as IDocumentContentStore, silent);
  const service = new DocumentService(repo as never, {} as never, { hasAccess: async () => Ok(true) } as never, gateway);
  return { service, writes };
}

const cases: Array<[string, Partial<IDocumentContentStore> & { enabled: boolean }, MessageCode]> = [
  ["storage is switched off", { enabled: false }, MessageCode.FILE_STORAGE_UNAVAILABLE],
  ["the object is missing", { enabled: true, get: async () => { throw new StorageFileNotFoundError("f1"); } }, MessageCode.DOCUMENT_CONTENT_UNAVAILABLE],
];

for (const [name, store, code] of cases) {
  test(`a stored document body is unavailable and read-only when ${name}`, async () => {
    const { service, writes } = storedDocument(store);
    const results = [
      await service.getById(1, OWNER),
      await service.update(1, OWNER, { content: EMPTY, editingSessionId: SESSION, baseContentVersion: 3 }),
      await service.update(1, OWNER, { title: "Novi naslov" }),
      await service.move(1, OWNER, { subjectId: 5, folderId: null, sortOrder: 1 }),
      await service.delete(1, OWNER),
    ];
    for (const result of results) {
      assert.ok(!result.ok);
      assert.equal(result.error.code, code);
      assert.equal(result.statusCode, 503);
    }
    assert.deepEqual(writes, [], "the row and its pointer are untouched");
  });
}

function attachments(storage: object, rows: Array<{ fileId: string; material_id: number }>) {
  const deleted: number[] = [];
  const service = new MaterialAttachmentService(
    { findById: async () => Ok({ subject_id: 5 }), isOwner: async () => Ok(true) } as never,
    {
      findByMaterial: async () => Ok(rows),
      findById: async () => Ok(rows[0] ?? null),
      delete: async (id: number) => { deleted.push(id); return Ok(undefined); },
    } as never,
    storage as never,
    silent,
    { resolveSubjectScope: async () => "lms/subject:5" } as never,
    { assertSubjectReadable: async () => Ok(undefined) } as never,
  );
  return { service, deleted };
}

test("switched off: material files cannot be removed, also not by deleting the material", async () => {
  const { service, deleted } = attachments({ disabled: true }, [{ fileId: "f1", material_id: 2 }]);
  for (const result of [await service.delete(OWNER, 2, 9), await service.deleteAllForMaterial(2)]) {
    assert.ok(!result.ok);
    assert.equal(result.error.code, MessageCode.FILE_STORAGE_UNAVAILABLE);
  }
  assert.deepEqual(deleted, []);
  assert.ok((await attachments({ disabled: true }, []).service.deleteAllForMaterial(2)).ok, "no files, nothing to protect");
});

test("a file that storage no longer has keeps its record", async () => {
  const storage = { getDownloadUrl: async () => { throw new StorageFileNotFoundError("f1"); } };
  const { service, deleted } = attachments(storage, [{ fileId: "f1", material_id: 2 }]);
  const result = await service.getDownloadUrl(9, { id: OWNER, role: "assistant" });
  assert.ok(!result.ok);
  assert.equal(result.error.code, MessageCode.FILE_NOT_FOUND);
  assert.deepEqual(deleted, []);
});

import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import {
  storageAuditLog, storageFiles, storageFileTypePolicies, storageLimits, storageObjects, storageOperations, storageQuotas,
} from "../src/Infrastructure/db/schema";
import { StorageFileNotFoundError, StorageRefusedError } from "../src/Domain/ports/fileStorageErrors";
import type { IObjectStore } from "../src/Domain/ports/IObjectStore";

const silent = { info() {}, warn() {}, error() {} };
const pdf = (text: string) => Buffer.from(`%PDF-1.7 ${text}`);

function memoryBucket() {
  const objects = new Map<string, Buffer>();
  const store: IObjectStore = {
    put: async (key, body) => { objects.set(key, body); },
    get: async (key) => objects.get(key) ?? null,
    delete: async (key) => { objects.delete(key); },
    presignDownload: async (key) => `https://bucket.invalid/${key}`,
    ping: async () => {},
  };
  return { objects, store };
}

test("file storage on the database: sharing, scopes, quotas and the bucket limit", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { StorageFileRepository } = await import("../src/Infrastructure/repositories/storage/StorageFileRepository");
  const { StorageRulesRepository } = await import("../src/Infrastructure/repositories/storage/StorageRulesRepository");
  const { StorageUsageRepository } = await import("../src/Infrastructure/repositories/storage/StorageUsageRepository");
  const { FileStorageService } = await import("../src/Application/services/storage/FileStorageService");
  const { StorageAdminService } = await import("../src/Application/services/storage/StorageAdminService");

  const rules = new StorageRulesRepository(db);
  const usage = new StorageUsageRepository(db);
  const bucket = memoryBucket();
  const storage = new FileStorageService(new StorageFileRepository(db), rules, usage, bucket.store, silent);
  const admin = new StorageAdminService(rules, usage);

  const label = randomUUID().slice(0, 8);
  const faculty = `lms/faculty:${label}`;
  const subject = `${faculty}/subject:1`;
  const other = `${faculty}/subject:2`;
  const actor = `test:${label}`;
  const content = pdf(label);
  const value = <T>(result: { ok: boolean; value?: T }) => { assert.ok(result.ok); return result.value as T; };

  try {
    const first = await storage.upload("Vežbe.pdf", "application/pdf", content, subject, actor, "materials/1");
    const second = await storage.upload("copy.pdf", "application/pdf", content, other, actor);
    assert.equal(bucket.objects.size, 1, "identical content is stored once");

    // Scopes: a file is reached from its own scope or above, never from a sibling.
    await assert.rejects(storage.download(first.fileId, other), StorageFileNotFoundError);
    const read = await storage.download(first.fileId, faculty);
    assert.ok(!read.notModified);
    assert.deepEqual(Buffer.from(read.body), content);
    assert.equal(read.contentType, "application/pdf");
    assert.match(read.contentDisposition!, /filename="Ve_be\.pdf"; filename\*=UTF-8''Ve%C5%BEbe\.pdf$/);
    assert.deepEqual(await storage.download(first.fileId, subject, read.etag!), { notModified: true, etag: read.etag });
    assert.match(await storage.getDownloadUrl(first.fileId, subject), /^https:\/\/bucket\.invalid\/objects\//);

    const inFolder = await storage.list(subject, { folderPath: "materials/" });
    assert.deepEqual(inFolder.items.map((item) => item.fileId), [first.fileId]);
    const all = await storage.list(faculty, { descendants: true, limit: 1 });
    const rest = await storage.list(faculty, { descendants: true, limit: 1, cursor: all.nextCursor! });
    assert.deepEqual([all.items[0]!.fileId, rest.items[0]!.fileId].sort(), [first.fileId, second.fileId].sort());
    assert.equal(rest.nextCursor, null);

    // A faculty quota covers the files of its subjects.
    value(await admin.setQuota(faculty, content.length * 2, 80, actor));
    await assert.rejects(storage.upload("more.pdf", "application/pdf", pdf(`${label} more`), subject, actor), StorageRefusedError);
    const [quota] = value(await admin.listQuotas(faculty));
    assert.equal(quota!.usage.usedBytes, content.length * 2);
    assert.equal(quota!.usage.state, "exceeded");
    assert.equal(value(await admin.scopeUsage(subject)).usedBytes, content.length);
    assert.equal(value(await admin.scopeUsage(subject)).limitBytes, content.length * 2);
    value(await admin.deleteQuota(faculty, actor));

    // Stored bytes are what the objects add up to, so a new month does not start from zero.
    const summary = value(await admin.bucketUsage());
    assert.equal(summary.storage.used, content.length);
    assert.ok(summary.classAOps.used >= 1 && summary.classBOps.used >= 2);
    assert.equal(summary.breakdown.find((row) => row.scope === faculty)?.fileCount, 2);
    await db.delete(storageOperations);
    assert.equal(value(await admin.bucketUsage()).storage.used, content.length);

    value(await admin.setLimits({ storageBytesLimit: content.length + 5 }, actor));
    await assert.rejects(storage.upload("big.pdf", "application/pdf", pdf(`${label} big`), subject, actor), StorageRefusedError);
    // The same content again adds no bytes, so the limit does not stop it.
    const third = await storage.upload("again.pdf", "application/pdf", content, subject, actor);
    value(await admin.setLimits({ storageBytesLimit: 10 * 1024 * 1024 * 1024 }, actor));
    assert.equal(value(await admin.bucketUsage()).storage.limit, 10 * 1024 * 1024 * 1024);
    assert.equal(value(await admin.bucketUsage()).classAOps.limit, 1_000_000);

    // File types: the default list, then a rule of the faculty's own.
    await assert.rejects(storage.upload("a.exe", "application/octet-stream", Buffer.from("MZ\0\0"), subject, actor), StorageRefusedError);
    await assert.rejects(storage.upload("renamed.pdf", "application/pdf", Buffer.from("plain text"), subject, actor), StorageRefusedError);
    value(await admin.setFileTypePolicy(faculty, ["txt"], ["text/plain"], actor));
    await assert.rejects(storage.upload("x.pdf", "application/pdf", content, subject, actor), StorageRefusedError);
    assert.equal(value(await admin.listFileTypePolicies())[0]!.scopePrefix, "");

    const statistics = value(await admin.statistics());
    assert.ok(statistics.totalFiles >= 3 && statistics.dedupRatio > 0);
    assert.equal(statistics.trend.at(-1)!.filesAdded >= 3, true);

    await storage.updateFolderPath(first.fileId, subject, "editor-library-hidden", actor);
    assert.equal((await storage.list(subject, { folderPath: "materials/" })).items.length, 0);

    // The object goes with the last file that uses it; a sibling's scope deletes nothing.
    await storage.delete(first.fileId, other, actor);
    await storage.delete(first.fileId, subject, actor);
    await storage.delete(second.fileId, faculty, actor);
    assert.equal(bucket.objects.size, 1);
    await storage.delete(third.fileId, subject, actor);
    assert.equal(bucket.objects.size, 0);
    await assert.rejects(storage.download(first.fileId, subject), StorageFileNotFoundError);

    const page = value(await admin.searchAudit({ actor, limit: 2 }));
    const next = value(await admin.searchAudit({ actor, limit: 2, cursor: page.nextCursor! }));
    assert.equal(page.data.length, 2);
    assert.ok(next.data.every((entry) => !page.data.some((seen) => seen.id === entry.id)));
    assert.equal(value(await admin.searchAudit({ actor, action: "file.delete.hard", limit: 50 })).data.length, 3);
  } finally {
    const files = await db.select({ objectId: storageFiles.objectId }).from(storageFiles).where(like(storageFiles.scope, `${faculty}%`));
    await db.delete(storageFiles).where(like(storageFiles.scope, `${faculty}%`));
    if (files.length) await db.delete(storageObjects).where(inArray(storageObjects.id, files.map((file) => file.objectId)));
    await db.delete(storageQuotas).where(like(storageQuotas.scope, `${faculty}%`));
    await db.delete(storageFileTypePolicies).where(like(storageFileTypePolicies.scopePrefix, `${faculty}%`));
    await db.delete(storageLimits).where(eq(storageLimits.setBy, actor));
    await db.delete(storageAuditLog).where(eq(storageAuditLog.actor, actor));
    await closeDb();
  }
});

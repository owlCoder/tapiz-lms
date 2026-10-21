import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { assistants, subjects } from "../src/Infrastructure/db/schema";
import { insertAndReturn } from "../src/Infrastructure/repositories/shared/mysqlWrites";

test("a document body write is guarded by version and lease in one UPDATE", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { DocumentRepository } = await import("../src/Infrastructure/repositories/documents/DocumentRepository");
  const repo = new DocumentRepository(db);
  const label = randomUUID().slice(0, 8);
  const session = randomUUID();
  const empty = { type: "doc", content: [] };
  let assistantId: number | undefined;
  let subjectId: number | undefined;
  try {
    assistantId = (await insertAndReturn(db, assistants, { email: `doc-${label}@example.invalid`, passwordHash: "x", firstName: "D" })).id;
    subjectId = (await insertAndReturn(db, subjects, { assistant_id: assistantId, name: "Docs", code: `DOC-${label}`, academicYear: "2026/2027" })).id;
    const created = await repo.create({ title: "Skripta", subjectId, folderId: null, ownerAssistantId: assistantId, sortOrder: 100 });
    assert.ok(created.ok);
    const id = created.value.id;
    const lease = await repo.acquireLease(id, assistantId, session, 60);
    assert.ok(lease.ok && lease.value);

    const pointer = { fileId: `file-${label}`, scope: `lms/subject:${subjectId}`, bytes: 42 };
    const first = await repo.updateContent(id, { expectedVersion: 0, sessionId: session, content: empty, pointer });
    assert.ok(first.ok && first.value);
    assert.equal(first.value.content_version, 1);
    assert.equal(first.value.content_file_id, pointer.fileId);
    assert.equal(first.value.content_scope, pointer.scope);

    const stale = await repo.updateContent(id, { expectedVersion: 0, sessionId: session, content: empty, pointer: null });
    assert.ok(stale.ok);
    assert.equal(stale.value, null, "a write from the old version matches no row");

    const otherSession = await repo.updateContent(id, { expectedVersion: 1, sessionId: randomUUID(), content: empty, pointer: null });
    assert.equal(otherSession.ok && otherSession.value, null, "a session without the lease matches no row");

    const referenced = await repo.findReferencedContentFileIds([pointer.fileId, "not-referenced"]);
    assert.deepEqual(referenced.ok && referenced.value, [pointer.fileId]);

    const inline = await repo.updateContent(id, { expectedVersion: 1, sessionId: session, content: { type: "doc", content: [{ type: "paragraph" }] }, pointer: null });
    assert.ok(inline.ok && inline.value);
    assert.equal(inline.value.content_file_id, null);
    assert.deepEqual(inline.value.content, { type: "doc", content: [{ type: "paragraph" }] });
  } finally {
    // Documents cascade from the subject.
    if (subjectId) await db.delete(subjects).where(eq(subjects.id, subjectId));
    if (assistantId) await db.delete(assistants).where(eq(assistants.id, assistantId));
    await closeDb();
  }
});

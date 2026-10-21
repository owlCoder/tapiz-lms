import { test } from "node:test";
import assert from "node:assert/strict";

import { strongestDocumentPermission } from "../src/Application/services/documents/documentAccessPolicy";
import { toDocumentDto, toDocumentLeaseDto } from "../src/Application/services/documents/documentMappers";
import { buildDocumentTree, strongestSharedPermission } from "../src/Infrastructure/repositories/documents/documentRepositoryHelpers";
import type { Document } from "../src/Domain/models/documents/Document";

function makeDocument(overrides: Partial<Document> = {}): Document {
  return {
    id: overrides.id ?? 1,
    title: overrides.title ?? "Doc",
    subject_id: overrides.subject_id ?? 7,
    folder_id: overrides.folder_id ?? null,
    owner_assistant_id: overrides.owner_assistant_id ?? 10,
    content: overrides.content ?? null,
    header_config: overrides.header_config ?? null,
    footer_config: overrides.footer_config ?? null,
    sort_order: overrides.sort_order ?? 100,
    editing_session_id: overrides.editing_session_id ?? null,
    editing_by_assistant_id: overrides.editing_by_assistant_id ?? null,
    editing_expires_at: overrides.editing_expires_at ?? null,
    createdAt: overrides.createdAt ?? new Date("2026-06-11T10:00:00.000Z"),
    updatedAt: overrides.updatedAt ?? new Date("2026-06-11T10:00:00.000Z"),
  } as Document;
}

test("strongestDocumentPermission keeps edit stronger than view", () => {
  assert.equal(strongestDocumentPermission("view", "edit"), "edit");
  assert.equal(strongestDocumentPermission("edit", "view"), "edit");
  assert.equal(strongestDocumentPermission("view", null), "view");
  assert.equal(strongestDocumentPermission(null, null), null);
});

test("document mappers preserve dto shape", () => {
  const doc = makeDocument({ folder_id: 5, editing_by_assistant_id: 12, editing_expires_at: new Date("2026-06-11T12:00:00.000Z") });
  const dto = toDocumentDto(doc, "owner", { type: "doc", content: [] });
  assert.equal(dto.folderId, 5);
  assert.equal(dto.permission, "owner");
  assert.equal(dto.editingByAssistantId, 12);

  const leaseDto = toDocumentLeaseDto({
    editingSessionId: "abc",
    editingByAssistantId: 12,
    editingExpiresAt: new Date("2026-06-11T12:00:00.000Z"),
  });
  assert.deepEqual(leaseDto, {
    sessionId: "abc",
    byAssistantId: 12,
    expiresAt: new Date("2026-06-11T12:00:00.000Z"),
  });
});

test("buildDocumentTree keeps owned docs separate from shared docs and prefers stronger shared permission", () => {
  const tree = buildDocumentTree(
    7,
    10,
    [
      { id: 1, name: "Mine", parent_id: null, assistant_id: 10, sort_order: 100 },
      { id: 2, name: "Shared", parent_id: null, assistant_id: 11, sort_order: 200 },
    ],
    [
      { id: 11, title: "Owned Doc", folder_id: 1, owner_assistant_id: 10, sort_order: 100, updatedAt: new Date("2026-06-11T10:00:00.000Z") },
      { id: 12, title: "Shared Doc", folder_id: 2, owner_assistant_id: 11, sort_order: 200, updatedAt: new Date("2026-06-11T10:00:00.000Z") },
    ],
    [
      { folder_id: 2, permission: "edit", shared_by: 99 },
    ],
    [
      { document_id: 12, permission: "view", shared_by: 88 },
    ],
  );

  assert.equal(tree.mine.folders.length, 1);
  assert.equal(tree.mine.documents.length, 1);
  assert.equal(tree.shared.folders.length, 1);
  assert.equal(tree.shared.documents.length, 1);
  assert.equal(tree.shared.documents[0]?.permission, "edit");
  assert.equal(tree.shared.documents[0]?.sharedByAssistantId, 99);
  assert.equal(strongestSharedPermission("view", "edit"), "edit");
});

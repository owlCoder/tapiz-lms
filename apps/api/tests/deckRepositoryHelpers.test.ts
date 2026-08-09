import { test } from "node:test";
import assert from "node:assert/strict";

import { buildDeckTree } from "../src/Infrastructure/repositories/decks/deckRepositoryHelpers";

const updatedAt = new Date("2026-08-09T10:00:00.000Z");

test("buildDeckTree exposes colleague folders so implicit subject decks stay reachable", () => {
  const tree = buildDeckTree(
    7,
    10,
    [
      { id: 2, name: "Colleague folder", parent_id: null, assistant_id: 11, sort_order: 100 },
    ],
    [
      {
        id: 12,
        title: "Subject deck",
        folder_id: 2,
        owner_assistant_id: 11,
        sort_order: 100,
        slide_count: 9,
        theme_id: null,
        locked_at: null,
        editing_by_assistant_id: null,
        updatedAt,
      },
    ],
    [],
    [],
  );

  assert.deepEqual(tree.shared.folders, [{
    id: 2,
    name: "Colleague folder",
    parentId: null,
    assistantId: 11,
    sortOrder: 100,
    permission: "edit",
    sharedByAssistantId: null,
  }]);
  assert.equal(tree.shared.decks[0]?.folderId, 2);
  assert.equal(tree.shared.decks[0]?.permission, "edit");
});

test("buildDeckTree preserves an explicit view-only folder share", () => {
  const tree = buildDeckTree(
    7,
    10,
    [
      { id: 2, name: "Read only", parent_id: null, assistant_id: 11, sort_order: 100 },
    ],
    [
      {
        id: 12,
        title: "Read-only deck",
        folder_id: 2,
        owner_assistant_id: 11,
        sort_order: 100,
        slide_count: 1,
        theme_id: null,
        locked_at: null,
        editing_by_assistant_id: null,
        updatedAt,
      },
    ],
    [{ folder_id: 2, permission: "view", shared_by: 11 }],
    [],
  );

  assert.equal(tree.shared.folders[0]?.permission, "view");
  assert.equal(tree.shared.folders[0]?.sharedByAssistantId, 11);
  assert.equal(tree.shared.decks[0]?.permission, "view");
});

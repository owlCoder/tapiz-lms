import { test } from "node:test";
import assert from "node:assert/strict";

import {
  SubjectContentAccessPolicy,
  type SubjectContentItem,
  type SharePermission,
} from "../src/Application/services/shared/SubjectContentAccessPolicy";
import { Ok, ErrCode, type Result } from "../src/shared/result";
import { MessageCode } from "../src/shared/errorCode";

/**
 * Covers the authorization rules documents and decks now share. These had no test before the
 * two duplicated policies were merged, which is exactly why they are worth pinning: the whole
 * point of one copy is that a rule change here cannot silently diverge between the two domains.
 */

const OWNER = 10;
const OTHER = 99;
const SUBJECT = 7;

function makeItem(overrides: Partial<SubjectContentItem> = {}): SubjectContentItem {
  return {
    id: overrides.id ?? 1,
    subject_id: overrides.subject_id ?? SUBJECT,
    folder_id: overrides.folder_id ?? null,
    owner_assistant_id: overrides.owner_assistant_id ?? OWNER,
  };
}

/** Builds a policy whose lookups return exactly what a test asks for. */
function makePolicy(opts: {
  item?: SubjectContentItem | null;
  directShare?: SharePermission | null;
  folderShare?: SharePermission | null;
  isMember?: boolean;
}) {
  const item = opts.item === undefined ? makeItem() : opts.item;
  return new SubjectContentAccessPolicy<SubjectContentItem>(
    {
      findById: async () => Ok(item),
      findDirectShare: async () => Ok(opts.directShare ?? null),
      findFolderShare: async () => Ok(opts.folderShare ?? null),
    },
    { findById: async () => Ok(null) },
    {
      hasAccess: async () => Ok(opts.isMember ?? false),
    } as unknown as ConstructorParameters<typeof SubjectContentAccessPolicy>[2],
    MessageCode.DOCUMENT_NOT_FOUND,
  );
}

function unwrap<T>(r: Result<T>): T {
  assert.equal(r.ok, true, `expected Ok, got ${JSON.stringify(r)}`);
  return (r as { ok: true; value: T }).value;
}

function errorCode(r: Result<unknown>): string {
  assert.equal(r.ok, false, "expected an error result");
  const e = (r as { ok: false; error: unknown }).error;
  return typeof e === "string" ? e : (e as { code: string }).code;
}

test("the owner always resolves to owner, regardless of shares or membership", async () => {
  const policy = makePolicy({ isMember: false });
  const permission = unwrap(await policy.resolvePermission(makeItem(), OWNER));
  assert.equal(permission, "owner");
});

test("a subject member with no share row gets edit", async () => {
  const policy = makePolicy({ isMember: true });
  const permission = unwrap(await policy.resolvePermission(makeItem(), OTHER));
  assert.equal(permission, "edit");
});

test("a deliberate view share narrows a subject member to read-only", async () => {
  // The rule that makes share-before-membership ordering load-bearing: membership alone would
  // grant edit, so checking it first would silently discard an intentional view-only share.
  const policy = makePolicy({ directShare: "view", isMember: true });
  const permission = unwrap(await policy.resolvePermission(makeItem(), OTHER));
  assert.equal(permission, "view");
});

test("a non-member with no share row gets nothing", async () => {
  const policy = makePolicy({ isMember: false });
  const permission = unwrap(await policy.resolvePermission(makeItem(), OTHER));
  assert.equal(permission, null);
});

test("an inherited folder share applies to an item inside that folder", async () => {
  const policy = makePolicy({ folderShare: "edit", isMember: false });
  const permission = unwrap(await policy.resolvePermission(makeItem({ folder_id: 3 }), OTHER));
  assert.equal(permission, "edit");
});

test("the stronger of a direct and an inherited share wins", async () => {
  const policy = makePolicy({ directShare: "view", folderShare: "edit", isMember: false });
  const permission = unwrap(await policy.resolvePermission(makeItem({ folder_id: 3 }), OTHER));
  assert.equal(permission, "edit");
});

test("a missing item surfaces the entity's own not-found code", async () => {
  const policy = makePolicy({ item: null });
  assert.equal(errorCode(await policy.load(1)), MessageCode.DOCUMENT_NOT_FOUND);
});

test("loadOwned refuses someone who only holds an edit share", async () => {
  const policy = makePolicy({ directShare: "edit", isMember: true });
  assert.equal(errorCode(await policy.loadOwned(1, OTHER)), MessageCode.ACCESS_DENIED);
});

test("requireEdit rejects a view-only caller with EDIT_NOT_ALLOWED, not ACCESS_DENIED", async () => {
  // The two failure modes are deliberately distinct: EDIT_NOT_ALLOWED is actionable (ask the
  // owner for edit rights), whereas ACCESS_DENIED means the item is not visible at all.
  const policy = makePolicy({ directShare: "view", isMember: true });
  assert.equal(
    errorCode(await policy.loadWithPermission(1, OTHER, true)),
    MessageCode.EDIT_NOT_ALLOWED,
  );
});

test("requireEdit admits a caller holding edit", async () => {
  const policy = makePolicy({ directShare: "edit", isMember: false });
  const loaded = unwrap(await policy.loadWithPermission(1, OTHER, true));
  assert.equal(loaded.permission, "edit");
});

test("a caller with no access at all is denied before the edit check runs", async () => {
  const policy = makePolicy({ isMember: false });
  assert.equal(
    errorCode(await policy.loadWithPermission(1, OTHER, true)),
    MessageCode.ACCESS_DENIED,
  );
});

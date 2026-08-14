import assert from "node:assert/strict";
import test from "node:test";
import { ContentLibraryService } from "../src/Application/services/contentLibrary/ContentLibraryService";
import { canTransitionCollectionState, dedupeContentReferences, type ContentCollection, type ContentLibraryActor } from "../src/Domain/models/ContentLibrary";
import { Ok } from "../src/shared/result";

const actor: ContentLibraryActor = { id: 10, role: "assistant", tenant: { facultyId: 12, universityId: 1 } };
const collection: ContentCollection = { id: 1, facultyId: 12, ownerId: 10, ownerRole: "assistant", scope: "faculty", subjectId: null, title: "Library", description: null, state: "draft", references: [], createdAt: new Date(), updatedAt: new Date(), publishedAt: null, archivedAt: null };
const publishedCollection: ContentCollection = { ...collection, id: 2, ownerId: 99, title: "Published library", state: "published", publishedAt: new Date() };

test("typed references dedupe by content type and id while preserving first order", () => {
  assert.deepEqual(dedupeContentReferences([
    { contentType: "document", contentId: 3 },
    { contentType: "deck", contentId: 3 },
    { contentType: "document", contentId: 3 },
  ]), [{ contentType: "document", contentId: 3 }, { contentType: "deck", contentId: 3 }]);
});

test("collection state transitions permit publish/archive once and reject resurrection", () => {
  assert.equal(canTransitionCollectionState("draft", "published"), true);
  assert.equal(canTransitionCollectionState("published", "archived"), true);
  assert.equal(canTransitionCollectionState("archived", "published"), false);
  assert.equal(canTransitionCollectionState("published", "published"), false);
});

test("service rejects a reference that is not owned by the current faculty", async () => {
  const repository = {
    findSource: async () => Ok(null),
  };
  const service = new ContentLibraryService(repository as never);
  const result = await service.createCollection(actor, { scope: "faculty", subjectId: null, title: "Library", description: null, references: [{ contentType: "form", contentId: 99 }] });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "RESOURCE_NOT_FOUND");
});

test("service refuses publishing an empty collection and archived collections cannot be edited", async () => {
  const repository = {
    getCollection: async (_tenant: unknown, id: number) => Ok(id === 1 ? collection : { ...collection, state: "archived" as const }),
    updateCollection: async () => Ok(null),
  };
  const service = new ContentLibraryService(repository as never);
  const publish = await service.publishCollection(actor, 1);
  assert.equal(publish.ok, false);
  if (!publish.ok) assert.equal(publish.error.code, "INVALID_REQUEST");
  const archived = await service.updateCollection(actor, 2, { title: "Renamed" });
  assert.equal(archived.ok, false);
  if (!archived.ok) assert.equal(archived.error.code, "INVALID_REQUEST");
});

test("students can list published collections but never see drafts", async () => {
  const repository = { listCollections: async () => Ok([collection, publishedCollection]) };
  const result = await new ContentLibraryService(repository as never).listCollections(
    { id: 20, role: "student", tenant: actor.tenant },
    {},
  );

  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.value.map((item) => item.id), [publishedCollection.id]);
});

test("students can resolve taxonomy labels used by published collections", async () => {
  const repository = { listTaxonomies: async () => Ok([]) };
  const result = await new ContentLibraryService(repository as never).listTaxonomies(
    { id: 20, role: "student", tenant: actor.tenant },
    false,
  );

  assert.equal(result.ok, true);
});

test("faculty managers are not content-library owners or editors", async () => {
  const repository = {
    listCollections: async () => Ok([publishedCollection]),
    createCollection: async () => { throw new Error("must not create"); },
  };
  const service = new ContentLibraryService(repository as never);
  const manager: ContentLibraryActor = { id: 30, role: "faculty_manager", tenant: actor.tenant };

  const list = await service.listCollections(manager, {});
  const create = await service.createCollection(manager, { scope: "faculty", subjectId: null, title: "Manager collection", description: null, references: [] });

  assert.equal(list.ok, false);
  assert.equal(create.ok, false);
  if (!list.ok) assert.equal(list.error.code, "ACCESS_DENIED");
  if (!create.ok) assert.equal(create.error.code, "ACCESS_DENIED");
});

test("assistants can edit only their own draft collections", async () => {
  const otherDraft = { ...collection, id: 3, ownerId: 99 };
  const repository = {
    getCollection: async (_tenant: unknown, id: number) => Ok(id === collection.id ? collection : otherDraft),
    updateCollection: async () => Ok({ ...collection, title: "Renamed" }),
  };
  const service = new ContentLibraryService(repository as never);

  const ownDraft = await service.updateCollection(actor, collection.id, { title: "Renamed" });
  const otherOwner = await service.updateCollection(actor, otherDraft.id, { title: "Not allowed" });

  assert.equal(ownDraft.ok, true);
  assert.equal(otherOwner.ok, false);
  if (!otherOwner.ok) assert.equal(otherOwner.error.code, "ACCESS_DENIED");
});

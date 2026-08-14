import test from "node:test";
import assert from "node:assert/strict";
import { ContentLibraryService } from "../src/Application/services/contentLibrary/ContentLibraryService";
import {
  canTransitionCollectionState,
  dedupeContentReferences,
  type ContentCollection,
  type ContentLibraryActor,
  type ContentReferenceInput,
} from "../src/Domain/models/ContentLibrary";
import type { IContentLibraryRepository } from "../src/Domain/repositories/contentLibrary/IContentLibraryRepository";
import { Ok } from "../src/shared/result";

const actor: ContentLibraryActor = {
  id: 11,
  role: "assistant",
  tenant: { universityId: 1, facultyId: 7 },
};

const baseCollection = (state: ContentCollection["state"] = "draft"): ContentCollection => ({
  id: 3,
  facultyId: 7,
  ownerId: actor.id,
  ownerRole: actor.role,
  scope: "faculty",
  subjectId: null,
  title: "Teaching collection",
  description: null,
  state,
  references: [],
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  publishedAt: state === "published" ? new Date("2026-01-02T00:00:00.000Z") : null,
  archivedAt: state === "archived" ? new Date("2026-01-03T00:00:00.000Z") : null,
});

function referenceKey(reference: ContentReferenceInput): string {
  return `${reference.contentType}:${reference.contentId}`;
}

function sourceFor(reference: ContentReferenceInput, subjectId: number | null = 22) {
  return { contentId: reference.contentId, title: `${reference.contentType} ${reference.contentId}`, subjectId };
}

test("content references dedupe by typed identity and preserve first-seen order", () => {
  const references: ContentReferenceInput[] = [
    { contentType: "document", contentId: 4 },
    { contentType: "deck", contentId: 4 },
    { contentType: "document", contentId: 4 },
    { contentType: "form", contentId: 9 },
  ];

  assert.deepEqual(dedupeContentReferences(references), [
    { contentType: "document", contentId: 4 },
    { contentType: "deck", contentId: 4 },
    { contentType: "form", contentId: 9 },
  ]);
});

test("createCollection validates sources, upserts references, and forwards ordered deduplicated items", async () => {
  const sources = new Map([
    ["document:4", sourceFor({ contentType: "document", contentId: 4 })],
    ["deck:4", sourceFor({ contentType: "deck", contentId: 4 })],
  ]);
  const upserted: ContentReferenceInput[] = [];
  let replaced: ContentReferenceInput[] = [];
  const repository = {
    findSource: async (_tenant: ContentLibraryActor["tenant"], input: ContentReferenceInput) => Ok(sources.get(referenceKey(input)) ?? null),
    upsertReference: async (_tenant: ContentLibraryActor["tenant"], input: ContentReferenceInput) => {
      upserted.push(input);
      return Ok({ id: upserted.length, facultyId: 7, ...input, subjectId: 22, title: "", taxonomyIds: [] });
    },
    createCollection: async () => Ok(baseCollection()),
    replaceCollectionReferences: async (_tenant: ContentLibraryActor["tenant"], _id: number, references: ContentReferenceInput[]) => {
      replaced = [...references];
      return Ok({ ...baseCollection(), references: references.map((reference, index) => ({ id: index + 1, facultyId: 7, ...reference, subjectId: 22, title: `${reference.contentType} ${reference.contentId}`, taxonomyIds: [] })) });
    },
  } as unknown as IContentLibraryRepository;

  const result = await new ContentLibraryService(repository).createCollection(actor, {
    scope: "faculty",
    subjectId: null,
    title: " Teaching collection ",
    description: null,
    references: [
      { contentType: "document", contentId: 4 },
      { contentType: "deck", contentId: 4 },
      { contentType: "document", contentId: 4 },
    ],
  });

  assert.equal(result.ok, true);
  assert.deepEqual(upserted, [
    { contentType: "document", contentId: 4 },
    { contentType: "deck", contentId: 4 },
  ]);
  assert.deepEqual(replaced, upserted);
});

test("subject collections reject references without the requested subject", async () => {
  let created = false;
  const repository = {
    findSource: async () => Ok({ contentId: 4, title: "Faculty material", subjectId: null }),
    createCollection: async () => {
      created = true;
      return Ok(baseCollection());
    },
  } as unknown as IContentLibraryRepository;

  const result = await new ContentLibraryService(repository).createCollection(actor, {
    scope: "subject",
    subjectId: 22,
    title: "Subject collection",
    description: null,
    references: [{ contentType: "material", contentId: 4 }],
  });

  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "RESOURCE_NOT_FOUND");
  assert.equal(created, false);
});

test("collection archive allows draft and published states, but never reopens archived state", () => {
  assert.equal(canTransitionCollectionState("draft", "archived"), true);
  assert.equal(canTransitionCollectionState("published", "archived"), true);
  assert.equal(canTransitionCollectionState("archived", "published"), false);
  assert.equal(canTransitionCollectionState("archived", "archived"), false);
});

test("archiveCollection transitions an owned published collection without changing its references", async () => {
  const current = { ...baseCollection("published"), references: [{ id: 10, facultyId: 7, contentType: "document" as const, contentId: 4, subjectId: 22, title: "Syllabus", taxonomyIds: [2] }] };
  let transition: { id: number; state: string } | null = null;
  const repository = {
    getCollection: async () => Ok(current),
    transitionCollection: async (_tenant: ContentLibraryActor["tenant"], id: number, state: "published" | "archived") => {
      transition = { id, state };
      return Ok({ ...current, state: "archived" as const, archivedAt: new Date() });
    },
  } as unknown as IContentLibraryRepository;

  const result = await new ContentLibraryService(repository).archiveCollection(actor, current.id);

  assert.equal(result.ok, true);
  assert.deepEqual(transition, { id: current.id, state: "archived" });
  if (result.ok) assert.deepEqual(result.value.references, current.references);
});

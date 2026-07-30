import { test } from "node:test";
import assert from "node:assert/strict";

import { QuestionTagService } from "../src/Application/services/knowledge/QuestionTagService";
import type { IQuestionBankReadRepository } from "../src/Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionRepository } from "../src/Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IQuestionTagRepository } from "../src/Domain/repositories/knowledge/bank/IQuestionTagRepository";
import { Ok } from "../src/shared/result";
import { StatusByMessageCode, MessageCode } from "../src/shared/errorCode";

function makeBankRepo(isOwner: (bankId: number, assistantId: number) => boolean = () => true): IQuestionBankReadRepository {
  return {
    findBySubject: async () => Ok([]),
    findBySubjectPaged: async () => Ok({ data: [], total: 0, page: 1, limit: 10, totalPages: 0 }),
    findById: async () => Ok(null),
    isOwner: async (bankId, assistantId) => Ok(isOwner(bankId, assistantId)),
    getDeleteSummary: async () => Ok({ hasCompletedAttempts: false, hasUnscoredAttempts: false, totalAttempts: 0 }),
    getAttemptsExport: async () => Ok([]),
  };
}

/** Base tag repo whose every write throws, so a test only has to override what it expects to be called. */
function makeTagRepo(overrides: Partial<IQuestionTagRepository> = {}): IQuestionTagRepository {
  return {
    listByBank: async () => Ok([]),
    findBankIdByTag: async () => Ok(1),
    findBankIdsByQuestions: async (ids) => Ok(new Map(ids.map((id) => [id, 1]))),
    create: async () => { throw new Error("not used"); },
    update: async () => { throw new Error("not used"); },
    delete: async () => { throw new Error("not used"); },
    setTagsForQuestion: async () => { throw new Error("not used"); },
    setBulkQuestionTags: async () => { throw new Error("not used"); },
    getTagsForQuestion: async () => Ok([]),
    getTagsForQuestions: async () => Ok(new Map()),
    drawRandomByTag: async () => Ok([]),
    ...overrides,
  };
}

function makeQuestionRepo(): IQuestionRepository {
  return {
    addQuestion: async () => { throw new Error("not used"); },
    addQuestionsBulk: async () => { throw new Error("not used"); },
    updateQuestion: async () => { throw new Error("not used"); },
    deleteQuestion: async () => { throw new Error("not used"); },
    findQuestionsByIds: async (ids) => Ok(ids.map((id) => ({
      id,
      text: `Q${id}`,
      type: "single",
      points: 1,
      explanation: null,
      position: id,
      options: [],
      tags: [],
    }))),
    findQuestionsPaged: async () => { throw new Error("not used"); },
    drawRandom: async () => { throw new Error("not used"); },
  };
}

test("drawByDistribution excludes already drawn questions when filling later tags", async () => {
  const calls: Array<{ tagId: number; count: number; excludeQuestionIds: number[] | undefined }> = [];
  const tagRepo = makeTagRepo({
    drawRandomByTag: async (tagId, count, excludeQuestionIds) => {
      calls.push({ tagId, count, excludeQuestionIds });
      if (tagId === 1) return Ok([101, 102]);
      if (tagId === 2) {
        assert.deepEqual(excludeQuestionIds, [101, 102]);
        return Ok([201, 202]);
      }
      return Ok([]);
    },
  });

  const service = new QuestionTagService(makeBankRepo(), tagRepo, makeQuestionRepo());
  const result = await service.drawByDistribution(1, 1, [
    { tagId: 1, count: 2 },
    { tagId: 2, count: 2 },
  ]);

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.length, 4);
  assert.deepEqual(calls, [
    { tagId: 1, count: 2, excludeQuestionIds: [] },
    { tagId: 2, count: 2, excludeQuestionIds: [101, 102] },
  ]);
});

test("drawByDistribution returns validation error when unique quota cannot be satisfied", async () => {
  const tagRepo = makeTagRepo({
    drawRandomByTag: async (tagId) => {
      if (tagId === 1) return Ok([101, 102]);
      return Ok([201]);
    },
  });

  const service = new QuestionTagService(makeBankRepo(), tagRepo, makeQuestionRepo());
  const result = await service.drawByDistribution(1, 1, [
    { tagId: 1, count: 2 },
    { tagId: 2, count: 2 },
  ]);

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.statusCode, StatusByMessageCode[MessageCode.NOT_ENOUGH_QUESTIONS_FOR_TAGS]);
  // Asserting the code, not prose: the API no longer emits user-facing text, and a code is
  // what the frontend actually resolves against its own i18n catalog.
  assert.equal(
    typeof result.error === "string" ? result.error : result.error.code,
    MessageCode.NOT_ENOUGH_QUESTIONS_FOR_TAGS,
  );
});

// Tags carry no assistant column, so the only thing standing between an assistant and every
// other faculty's tags is the bank ownership lookup in the service. These lock that in: each
// asserts the write never reached the repository, not merely that an error came back.
// Assistant 1 owns bank 1 only; bank 77 belongs to someone else entirely.
const FOREIGN_BANK_OWNER = (bankId: number, assistantId: number) => assistantId === 1 && bankId === 1;

test("updateTag: a tag belonging to another assistant's bank is rejected, not renamed", async () => {
  let updated = false;
  const tagRepo = makeTagRepo({
    findBankIdByTag: async () => Ok(77),
    update: async () => { updated = true; throw new Error("must not be reached"); },
  });

  const service = new QuestionTagService(makeBankRepo(FOREIGN_BANK_OWNER), tagRepo, makeQuestionRepo());
  const result = await service.updateTag(5, 999, "hijacked", "#ff0000");

  assert.equal(result.ok, false);
  assert.equal(updated, false, "update must not run for a bank the caller does not own");
});

test("deleteTag: a tag belonging to another assistant's bank is rejected, not deleted", async () => {
  let deleted = false;
  const tagRepo = makeTagRepo({
    findBankIdByTag: async () => Ok(77),
    delete: async () => { deleted = true; throw new Error("must not be reached"); },
  });

  const service = new QuestionTagService(makeBankRepo(FOREIGN_BANK_OWNER), tagRepo, makeQuestionRepo());
  const result = await service.deleteTag(5, 999);

  assert.equal(result.ok, false);
  assert.equal(deleted, false, "delete must not run for a bank the caller does not own");
});

test("setQuestionTags: a question in another assistant's bank is rejected, not retagged", async () => {
  let written = false;
  const tagRepo = makeTagRepo({
    findBankIdsByQuestions: async (ids) => Ok(new Map(ids.map((id) => [id, 77]))),
    setTagsForQuestion: async () => { written = true; throw new Error("must not be reached"); },
  });

  const service = new QuestionTagService(makeBankRepo(FOREIGN_BANK_OWNER), tagRepo, makeQuestionRepo());
  const result = await service.setQuestionTags(42, 999, []);

  assert.equal(result.ok, false);
  assert.equal(written, false, "tags must not be written for a question the caller does not own");
});

test("setBulkQuestionTags: one foreign question rejects the whole batch, nothing is written", async () => {
  let written = false;
  const tagRepo = makeTagRepo({
    // Question 1 is the caller's; question 2 belongs to a bank they do not own.
    findBankIdsByQuestions: async () => Ok(new Map([[1, 1], [2, 77]])),
    setBulkQuestionTags: async () => { written = true; throw new Error("must not be reached"); },
  });

  const service = new QuestionTagService(makeBankRepo(FOREIGN_BANK_OWNER), tagRepo, makeQuestionRepo());
  const result = await service.setBulkQuestionTags(1, [
    { questionId: 1, tagIds: [] },
    { questionId: 2, tagIds: [] },
  ]);

  assert.equal(result.ok, false);
  assert.equal(written, false, "a batch containing a foreign question must not be written at all");
});

test("setQuestionTags: applying a tag from a bank the caller does not own is rejected", async () => {
  let written = false;
  const tagRepo = makeTagRepo({
    // The question is the caller's, but the tag being applied belongs to a foreign bank.
    findBankIdsByQuestions: async (ids) => Ok(new Map(ids.map((id) => [id, 1]))),
    findBankIdByTag: async () => Ok(77),
    setTagsForQuestion: async () => { written = true; throw new Error("must not be reached"); },
  });

  const service = new QuestionTagService(makeBankRepo(FOREIGN_BANK_OWNER), tagRepo, makeQuestionRepo());
  const result = await service.setQuestionTags(42, 1, [900]);

  assert.equal(result.ok, false);
  assert.equal(written, false, "a foreign tag must not be attachable to an owned question");
});

test("setQuestionTags: the owner's own question and tags still succeed", async () => {
  let written = false;
  const tagRepo = makeTagRepo({
    setTagsForQuestion: async () => { written = true; return Ok(undefined); },
  });

  const service = new QuestionTagService(makeBankRepo(FOREIGN_BANK_OWNER), tagRepo, makeQuestionRepo());
  const result = await service.setQuestionTags(42, 1, [7]);

  assert.equal(result.ok, true);
  assert.equal(written, true, "the guard must not block the legitimate owner");
});

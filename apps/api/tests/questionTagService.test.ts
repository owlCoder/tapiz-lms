import { test } from "node:test";
import assert from "node:assert/strict";

import { QuestionTagService } from "../src/Application/services/knowledge/QuestionTagService";
import type { IQuestionBankReadRepository } from "../src/Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionRepository } from "../src/Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IQuestionTagRepository } from "../src/Domain/repositories/knowledge/bank/IQuestionTagRepository";
import { Ok } from "../src/shared/result";
import { StatusByCode, ErrorCode } from "../src/shared/errorCode";

function makeBankRepo(): IQuestionBankReadRepository {
  return {
    findBySubject: async () => Ok([]),
    findBySubjectPaged: async () => Ok({ data: [], total: 0, page: 1, limit: 10, totalPages: 0 }),
    findById: async () => Ok(null),
    isOwner: async () => Ok(true),
    getDeleteSummary: async () => Ok({ hasCompletedAttempts: false, hasUnscoredAttempts: false, totalAttempts: 0 }),
    getAttemptsExport: async () => Ok([]),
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
  const tagRepo: IQuestionTagRepository = {
    listByBank: async () => Ok([]),
    create: async () => { throw new Error("not used"); },
    update: async () => { throw new Error("not used"); },
    delete: async () => { throw new Error("not used"); },
    setTagsForQuestion: async () => { throw new Error("not used"); },
    setBulkQuestionTags: async () => { throw new Error("not used"); },
    getTagsForQuestion: async () => Ok([]),
    getTagsForQuestions: async () => Ok(new Map()),
    drawRandomByTag: async (tagId, count, excludeQuestionIds) => {
      calls.push({ tagId, count, excludeQuestionIds });
      if (tagId === 1) return Ok([101, 102]);
      if (tagId === 2) {
        assert.deepEqual(excludeQuestionIds, [101, 102]);
        return Ok([201, 202]);
      }
      return Ok([]);
    },
  };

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
  const tagRepo: IQuestionTagRepository = {
    listByBank: async () => Ok([]),
    create: async () => { throw new Error("not used"); },
    update: async () => { throw new Error("not used"); },
    delete: async () => { throw new Error("not used"); },
    setTagsForQuestion: async () => { throw new Error("not used"); },
    setBulkQuestionTags: async () => { throw new Error("not used"); },
    getTagsForQuestion: async () => Ok([]),
    getTagsForQuestions: async () => Ok(new Map()),
    drawRandomByTag: async (tagId) => {
      if (tagId === 1) return Ok([101, 102]);
      return Ok([201]);
    },
  };

  const service = new QuestionTagService(makeBankRepo(), tagRepo, makeQuestionRepo());
  const result = await service.drawByDistribution(1, 1, [
    { tagId: 1, count: 2 },
    { tagId: 2, count: 2 },
  ]);

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.statusCode, StatusByCode[ErrorCode.VALIDATION]);
  assert.equal(result.error, "Nema dovoljno jedinstvenih pitanja za traženu raspodelu tagova");
});

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildCounterTtlSeconds,
  buildDraftSubmitDto,
  getAttemptExpiryDate,
  getAttemptOrder,
  hasAttemptExpired,
  scoreAttemptQuestions,
} from "../src/Application/services/knowledge/quizAttemptHelpers";

test("buildDraftSubmitDto normalizes nullable and malformed draft values", () => {
  assert.deepEqual(buildDraftSubmitDto(null), { answers: [] });
  assert.deepEqual(buildDraftSubmitDto({
    10: [1, 2],
    11: undefined as unknown as number[],
  }), {
    answers: [
      { questionId: 10, selectedOptions: [1, 2] },
      { questionId: 11, selectedOptions: [] },
    ],
  });
});

test("attempt expiry helpers preserve previous timing semantics", () => {
  const startedAt = new Date("2026-06-11T10:00:00.000Z");
  const expiresAt = getAttemptExpiryDate(startedAt, 15);

  assert.deepEqual(expiresAt, new Date("2026-06-11T10:15:00.000Z"));
  assert.equal(hasAttemptExpired(startedAt, 15, new Date("2026-06-11T10:14:59.000Z").getTime()), false);
  assert.equal(hasAttemptExpired(startedAt, 15, new Date("2026-06-11T10:15:00.000Z").getTime()), true);
  assert.equal(hasAttemptExpired(startedAt, null, Date.now()), false);
});

test("buildCounterTtlSeconds keeps the 72h minimum and extends past closing time", () => {
  const realNow = Date.now;
  Date.now = () => new Date("2026-06-11T10:00:00.000Z").getTime();
  try {
    assert.equal(buildCounterTtlSeconds(null), 72 * 3600);
    const closesSoon = new Date("2026-06-11T11:00:00.000Z").toISOString();
    assert.equal(buildCounterTtlSeconds(closesSoon), 72 * 3600);

    const closesLater = new Date("2026-06-15T10:00:00.000Z").toISOString();
    assert.equal(buildCounterTtlSeconds(closesLater), 4 * 24 * 3600 + 24 * 3600);
  } finally {
    Date.now = realNow;
  }
});

test("scoreAttemptQuestions only scores questions drawn for the attempt", () => {
  const result = scoreAttemptQuestions(
    { penaltyPercent: 0 },
    [
      {
        id: 1,
        text: "Q1",
        type: "single",
        points: 5,
        options: [
          { id: 11, text: "A", position: 1, is_correct: true },
          { id: 12, text: "B", position: 2, is_correct: false },
        ],
      },
      {
        id: 2,
        text: "Q2",
        type: "single",
        points: 5,
        options: [
          { id: 21, text: "A", position: 1, is_correct: true },
          { id: 22, text: "B", position: 2, is_correct: false },
        ],
      },
    ],
    [2],
    { answers: [{ questionId: 2, selectedOptions: [21] }] },
  );

  assert.equal(result.totalScore, 5);
  assert.equal(result.maxScore, 5);
  assert.equal(result.answers.length, 1);
  assert.equal(result.answers[0]?.questionId, 2);
});

test("getAttemptOrder falls back to empty collections", () => {
  assert.deepEqual(getAttemptOrder({ questionOrder: null as unknown as number[], optionOrders: null as unknown as Record<number, number[]> }), {
    questionOrder: [],
    optionOrders: {},
  });
});

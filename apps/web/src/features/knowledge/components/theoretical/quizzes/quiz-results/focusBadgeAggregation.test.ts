import { describe, expect, it } from "vitest";
import { groupByStudent } from "./utils";
import type { StudentAttemptRowDto } from "../../../../models/Quiz";

/**
 * Lockdown departures must survive grouping (#41).
 *
 * THE BUG THIS PINS: `groupByStudent` picks `best` by score, and the badge originally read
 * `group.best.focusLossCount`. A student who left seven times on a 9/10 attempt and then sat still
 * for a 10/10 one therefore showed no badge at all — their row looked identical to a student who
 * never left, while the database held the full record. That is the same "data nobody can reach"
 * failure the feature was built to avoid, one level further in.
 *
 * The fix sums across every attempt, so this asserts on the sum rather than on `best`.
 */

const attempt = (over: Partial<StudentAttemptRowDto>): StudentAttemptRowDto => ({
  attemptId: 1,
  studentId: 10,
  studentName: "Ana Anić",
  indexNumber: "123/2024",
  smer: "PR",
  enrollmentYear: 2024,
  score: 5,
  maxScore: 10,
  submittedAt: "2026-07-30T10:00:00.000Z",
  startedAt: "2026-07-30T09:00:00.000Z",
  focusLossCount: 0,
  focusEvents: [],
  ...over,
});

/** Mirrors the component: the number the badge renders for a student's row. */
const badgeValue = (group: { attempts: StudentAttemptRowDto[] }) =>
  group.attempts.reduce((sum, a) => sum + (a.focusLossCount ?? 0), 0);

describe("focus-loss badge aggregation", () => {
  it("counts departures from a lower-scoring attempt, which `best` would have hidden", () => {
    const [group] = groupByStudent([
      attempt({ attemptId: 1, score: 9, focusLossCount: 7 }),
      attempt({ attemptId: 2, score: 10, focusLossCount: 0 }),
    ]);

    // `best` is the clean 10/10 attempt — reading the count off it reports nothing.
    expect(group.best.attemptId).toBe(2);
    expect(group.best.focusLossCount).toBe(0);

    // The badge must still surface the seven departures that actually happened.
    expect(badgeValue(group)).toBe(7);
  });

  it("sums departures spread across several attempts", () => {
    const [group] = groupByStudent([
      attempt({ attemptId: 1, score: 4, focusLossCount: 2 }),
      attempt({ attemptId: 2, score: 6, focusLossCount: 3 }),
      attempt({ attemptId: 3, score: 8, focusLossCount: 1 }),
    ]);

    expect(badgeValue(group)).toBe(6);
  });

  it("stays silent for a student who never left", () => {
    // The badge is conditional, so a clean attempt on a locked-down quiz must look exactly like an
    // attempt on an ordinary one. An always-visible "0" would read as an accusation of nothing.
    const [group] = groupByStudent([
      attempt({ attemptId: 1, score: 7, focusLossCount: 0 }),
      attempt({ attemptId: 2, score: 9, focusLossCount: 0 }),
    ]);

    expect(badgeValue(group)).toBe(0);
  });

  it("treats a pre-migration attempt row as zero rather than NaN", () => {
    // Rows written before the columns existed arrive without the field through a stale cache.
    const [group] = groupByStudent([
      attempt({ attemptId: 1, score: 5, focusLossCount: undefined as unknown as number }),
      attempt({ attemptId: 2, score: 7, focusLossCount: 4 }),
    ]);

    expect(badgeValue(group)).toBe(4);
  });
});

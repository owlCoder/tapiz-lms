import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

import { expandWorkloadToRequirements } from "../src/Application/services/timetable/solver/workloadExpansion";
import type { GenerateRequirement } from "../src/Domain/services/timetable/ITimetableService";

/**
 * Mirrors `TimetableService.generateVersion`'s occurrence-id construction. The service builds these
 * inline while assembling activities; this reproduces just the identity part so the uniqueness
 * invariant can be asserted without a live DB and DI container.
 */
function occurrenceIds(requirements: GenerateRequirement[]): string[] {
  const ids: string[] = [];
  for (const [requirementIndex, requirement] of requirements.entries()) {
    for (let g = 0; g < requirement.groupCount; g++) {
      ids.push(`${requirementIndex}-${requirement.subjectId}-${requirement.sessionType}-${g}`);
    }
  }
  return ids;
}

function req(over: Partial<GenerateRequirement> = {}): GenerateRequirement {
  return { subjectId: 1, sessionType: "lecture", groupCount: 1, instructorIds: [], ...over };
}

test("a subject declared manually and expanded from a workload yields distinct occurrence ids", () => {
  // The exact shape the FM produces by leaving the auto-populated workload row in place and also
  // adding a manual row for the same subject. Duplicate ids here become duplicate MILP candidate
  // ids, which HiGHS rejects as a malformed model rather than reporting as infeasible.
  const manual = req({ subjectId: 1, sessionType: "lecture" });
  const fromWorkload = expandWorkloadToRequirements({
    subjectId: 1,
    weeklyHours: { lecture: 2 },
    studentCount: 30,
    instructorIds: [],
  });

  const ids = occurrenceIds([manual, ...fromWorkload]);

  assert.equal(new Set(ids).size, ids.length, `occurrence ids must be unique, got ${JSON.stringify(ids)}`);
});

test("two identical manual requirements stay distinct", () => {
  const ids = occurrenceIds([req(), req()]);

  assert.equal(ids.length, 2);
  assert.equal(new Set(ids).size, 2);
});

test("multi-group requirements stay unique across requirements and groups", () => {
  const ids = occurrenceIds([
    req({ subjectId: 5, sessionType: "exercise_computer", groupCount: 3 }),
    req({ subjectId: 5, sessionType: "exercise_computer", groupCount: 3 }),
  ]);

  assert.equal(ids.length, 6);
  assert.equal(new Set(ids).size, 6);
});

test("a single requirement keeps one id per group", () => {
  const ids = occurrenceIds([req({ subjectId: 7, sessionType: "exercise_auditory", groupCount: 2 })]);

  assert.deepEqual(ids, ["0-7-exercise_auditory-0", "0-7-exercise_auditory-1"]);
});

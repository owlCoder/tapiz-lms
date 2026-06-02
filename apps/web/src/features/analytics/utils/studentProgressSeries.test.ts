// Unit tests for the per-student progress data-shaping helpers.
import { describe, it } from "vitest";
import assert from "node:assert/strict";
import {
  buildAttendanceProgressSeries,
  summarizeAttendanceProgress,
} from "./studentProgressSeries";
import type { AttendanceMatrixRow } from "../../../shared/models/AttendanceStats";
import type { Session } from "../../../shared/models/Session";

function session(id: number, sessionNumber: number, sessionType = "Predavanja"): Session {
  return {
    id,
    sessionNumber,
    sessionType: sessionType as Session["sessionType"],
    qrToken: "",
    qrExpiresAt: "",
    isActive: false,
    createdAt: "",
  };
}

function row(sessions: Record<number, boolean>): AttendanceMatrixRow {
  const totalCount = Object.values(sessions).filter(Boolean).length;
  return {
    studentId: 1,
    firstName: "A",
    lastName: "B",
    indexNumber: "100",
    smer: "RT",
    enrollmentYear: "2024",
    sessions,
    totalCount,
  };
}

describe("buildAttendanceProgressSeries", () => {
  it("returns an empty series when there is no matrix row or no sessions", () => {
    assert.deepEqual(buildAttendanceProgressSeries(undefined, [session(1, 1)]), []);
    assert.deepEqual(buildAttendanceProgressSeries(row({}), []), []);
  });

  it("sorts by session number and accumulates present count and rate over time", () => {
    // Out of order on purpose; row keyed by session id.
    const sessions = [session(30, 3), session(10, 1), session(20, 2)];
    const series = buildAttendanceProgressSeries(
      row({ 10: true, 20: false, 30: true }),
      sessions,
    );

    assert.equal(series.length, 3);
    assert.deepEqual(series.map((p) => p.sessionNumber), [1, 2, 3]);
    assert.deepEqual(series.map((p) => p.wasPresent), [true, false, true]);
    assert.deepEqual(series.map((p) => p.cumulativePresent), [1, 1, 2]);
    // 1/1=100, 1/2=50, 2/3=67 (rounded)
    assert.deepEqual(series.map((p) => p.cumulativeRate), [100, 50, 67]);
  });

  it("treats missing session entries as absences", () => {
    const series = buildAttendanceProgressSeries(row({ 1: true }), [session(1, 1), session(2, 2)]);
    assert.deepEqual(series.map((p) => p.wasPresent), [true, false]);
    assert.deepEqual(series.map((p) => p.cumulativeRate), [100, 50]);
  });
});

describe("summarizeAttendanceProgress", () => {
  it("returns zeros when there is no row or no sessions", () => {
    assert.deepEqual(summarizeAttendanceProgress(undefined, [session(1, 1)]), {
      present: 0,
      absent: 0,
      total: 0,
      rate: 0,
    });
    assert.deepEqual(summarizeAttendanceProgress(row({ 1: true }), []), {
      present: 0,
      absent: 0,
      total: 0,
      rate: 0,
    });
  });

  it("counts present/absent and rounds the rate", () => {
    const sessions = [session(1, 1), session(2, 2), session(3, 3)];
    assert.deepEqual(summarizeAttendanceProgress(row({ 1: true, 2: false, 3: true }), sessions), {
      present: 2,
      absent: 1,
      total: 3,
      rate: 67,
    });
  });
});

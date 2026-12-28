import { describe, expect, it } from "vitest";
import type { SheetFull } from "../../../shared/models/SheetFull";
import { cellState, compareYears, rowDiffers } from "./transferReview";

const sheet = (columns: [number, string][], rows: [number, Record<number, string>][]) => ({
  columns: columns.map(([id, name], position) => ({ id, name, type: "number", position })),
  rows: rows.map(([studentId, computedCells]) => ({ id: studentId, studentId, studentName: `S${studentId}`, indexNumber: `SI ${studentId}`, computedCells })),
}) as unknown as SheetFull;

describe("cellState", () => {
  it("compares points as numbers", () => {
    expect(cellState("7,5", "7.50")).toBe("same");
    expect(cellState("7", "8")).toBe("different");
    expect(cellState("7", "")).toBe("missing");
    expect(cellState("", "8")).toBe("none");
  });
});

describe("compareYears", () => {
  const older = sheet([[1, "Prisustvo"], [2, "Ispit"]], [[10, { 1: "8", 2: "40" }], [11, { 1: "6" }], [12, { 1: "3" }]]);
  const newer = sheet([[5, "Prisustvo"], [6, "Ispit"]], [[10, { 5: "8" }], [11, { 5: "5" }], [13, {}]]);
  const result = compareYears(older, newer);

  it("lists only students who are in both years", () => {
    expect(result.rows.map((row) => row.studentId)).toEqual([10, 11]);
  });

  it("marks the columns the new year uses", () => {
    expect(result.columns.map((column) => column.used)).toEqual([true, false]);
  });

  it("finds the rows that differ in the shown columns", () => {
    expect(result.rows.filter((row) => rowDiffers(row, [0])).map((row) => row.studentId)).toEqual([11]);
  });
});

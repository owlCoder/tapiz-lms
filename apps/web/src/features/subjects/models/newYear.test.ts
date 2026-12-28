import { describe, expect, it } from "vitest";
import type { SheetFull } from "../../../shared/models/SheetFull";
import { candidatesOf, comparableSheets, inChunks, mapColumns, newYearOptions, pairSheets } from "./newYear";

const column = (id: number, name: string, position: number, type: "number" | "formula" = "number") =>
  ({ id, name, type, formula: null, position, maxPoints: 10, passThreshold: null, isHidden: false });

describe("mapColumns", () => {
  const source = { columns: [column(2, "Kolokvijum", 1), column(1, "Prisustvo", 0), column(3, "Ukupno", 2, "formula")] };
  const copy = { columns: [column(11, "Prisustvo", 0), column(12, "Kolokvijum", 1), column(13, "Ukupno", 2, "formula")] };

  it("pairs the chosen columns with their copies", () => {
    expect(mapColumns(source, copy, new Set([2]))).toEqual([{ sourceColId: 2, targetColId: 12 }]);
  });

  it("never carries a formula", () => {
    expect(mapColumns(source, copy, new Set([3]))).toEqual([]);
  });

  it("refuses to write into a column that does not line up", () => {
    const moved = { columns: [column(11, "Kolokvijum", 0), column(12, "Prisustvo", 1)] };
    expect(() => mapColumns(source, moved, new Set([1]))).toThrow();
  });
});

describe("candidatesOf", () => {
  const sheet = {
    rows: [
      { id: 1, position: 0, studentId: 5, studentName: "Ana Anić", indexNumber: "SI 2/2025", transferredFromYear: null, computedCells: {} },
      { id: 2, position: 1, studentId: null, studentName: "Bez naloga", indexNumber: "SI 3/2025", transferredFromYear: null, computedCells: {} },
    ],
  } as unknown as SheetFull;
  const enrolled = (id: number, indexNumber: number) =>
    ({ id, enrolledAt: "", student: { id, firstName: "Ivo", lastName: "Ivić", smer: "SI", indexNumber, enrollmentYear: 2025 } }) as never;

  it("joins the table rows and the enrolled students, once each, by index", () => {
    expect(candidatesOf([enrolled(5, 2), enrolled(6, 10), enrolled(7, 1)], [sheet]).map((item) => item.studentId)).toEqual([7, 5, 6]);
  });
});

describe("sheets", () => {
  const sheet = (id: number, name: string) => ({ id, name });

  it("pairs a copy with the table of the same name, in the order they were made", () => {
    expect(pairSheets([sheet(2, "Vežbe"), sheet(1, "Ispit")], [sheet(9, "Vežbe"), sheet(8, "Ispit")]))
      .toEqual([[sheet(1, "Ispit"), sheet(8, "Ispit")], [sheet(2, "Vežbe"), sheet(9, "Vežbe")]]);
  });

  it("still offers a comparison when years linked by hand name their tables differently", () => {
    expect(comparableSheets([sheet(1, "ODP 25")], [sheet(2, "ODP 26")])).toEqual([[sheet(1, "ODP 25"), sheet(2, "ODP 26")]]);
    expect(comparableSheets([], [sheet(2, "ODP 26")])).toEqual([]);
  });
});

describe("new year", () => {
  it("splits a long list to what one request takes", () => {
    expect(inChunks([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
  });

  it("offers the years after the newest that the course does not have", () => {
    expect(newYearOptions(["2025/2026", "2027/2028"], "2025/2026", "2026/2027").slice(0, 2)).toEqual(["2026/2027", "2028/2029"]);
  });
});

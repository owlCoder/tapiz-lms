import { describe, expect, it } from "vitest";
import { selectCommitRows } from "./bulkGradeImport.helpers";
import type { BulkGradeImportPreviewRow } from "./bulkGradeImport.types";

const row = (over: Partial<BulkGradeImportPreviewRow>): BulkGradeImportPreviewRow => ({
  rowIndex: 1,
  studentIdentifier: "1001",
  resolvedStudentId: 5,
  value: "10",
  status: "ok",
  ...over,
});

describe("selectCommitRows", () => {
  it("keeps only ok rows and maps to identifier + value", () => {
    const rows = [
      row({ rowIndex: 1, studentIdentifier: "1001", value: "10", status: "ok" }),
      row({ rowIndex: 2, studentIdentifier: "1002", value: "x", status: "error", error: "Invalid value" }),
      row({ rowIndex: 3, studentIdentifier: "1003", value: "8", status: "ok" }),
    ];

    expect(selectCommitRows(rows)).toEqual([
      { studentIdentifier: "1001", value: "10" },
      { studentIdentifier: "1003", value: "8" },
    ]);
  });

  it("drops resolvedStudentId, rowIndex, status and error from the payload", () => {
    const result = selectCommitRows([row({ status: "ok" })]);
    expect(result).toEqual([{ studentIdentifier: "1001", value: "10" }]);
    expect(Object.keys(result[0])).toEqual(["studentIdentifier", "value"]);
  });

  it("returns an empty array when there are no ok rows", () => {
    expect(selectCommitRows([row({ status: "error", error: "bad" })])).toEqual([]);
    expect(selectCommitRows([])).toEqual([]);
  });
});

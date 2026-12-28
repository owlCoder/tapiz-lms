import { describe, expect, it } from "vitest";
import { transferSourceSubjects } from "./transferSources";

const subject = (id: number, code: string, academicYear: string, smer = "PR") => ({ id, code, academicYear, smer });

describe("transferSourceSubjects", () => {
  const all = [
    subject(1, "ERS", "2024/2025"),
    subject(2, "ERS", "2026/2027"),
    subject(3, "ERS", "2025/2026"),
    subject(4, "ERS", "2027/2028"),
    subject(5, "OIB", "2025/2026"),
    subject(6, "ERS", "2025/2026", "SIIT"),
  ];

  it("offers only the same course, in this year or an earlier one, newest first", () => {
    expect(transferSourceSubjects(all, 2).map((item) => item.id)).toEqual([2, 3, 1]);
  });

  it("offers nothing when the open subject is unknown", () => {
    expect(transferSourceSubjects(all, 99)).toEqual([]);
  });
});

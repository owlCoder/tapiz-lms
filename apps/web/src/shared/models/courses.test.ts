import { describe, expect, it } from "vitest";
import { courseOf, followingAcademicYear, groupCourses, latestYears, sortCourses } from "./courses";

const subject = (id: number, code: string, academicYear: string, extra: { smer?: string; isActive?: boolean } = {}) =>
  ({ id, code, academicYear, smer: "SI", ...extra });

describe("groupCourses", () => {
  const list = [
    subject(1, "ODP", "2025/2026"),
    subject(2, "BP", "2026/2027"),
    subject(3, "odp", "2026/2027"),
    subject(4, "ODP", "2026/2027", { smer: "RN" }),
  ];

  it("joins the years of one course and keeps the study programmes apart", () => {
    expect(groupCourses(list).map((course) => course.years.map((year) => year.id))).toEqual([[3, 1], [2], [4]]);
  });

  it("opens the newest year in use", () => {
    const [course] = groupCourses([subject(1, "ODP", "2025/2026"), subject(3, "ODP", "2026/2027", { isActive: false })]);
    expect(course!.latest.id).toBe(1);
  });

  it("opens the newest year when every year is archived", () => {
    const [course] = groupCourses([subject(1, "ODP", "2024/2025", { isActive: false }), subject(3, "ODP", "2025/2026", { isActive: false })]);
    expect(course!.latest.id).toBe(3);
  });

  it("does not join subjects without a code", () => {
    expect(groupCourses([subject(1, "", "2025/2026"), subject(2, "", "2026/2027")])).toHaveLength(2);
  });

  it("finds the course of a subject and keeps a chosen older year in short lists", () => {
    expect(courseOf(list, 1)?.latest.id).toBe(3);
    expect(latestYears(list).map((year) => year.id)).toEqual([3, 2, 4]);
    expect(latestYears(list, 1).map((year) => year.id)).toEqual([1, 2, 4]);
  });
});

describe("sortCourses", () => {
  const named = (id: number, code: string, academicYear: string, name: string, sortOrder: number) => ({ ...subject(id, code, academicYear), name, sortOrder });

  it("keeps a course in its place when a year is added to it", () => {
    const list = [
      named(9, "BP", "2027/2028", "Baze", 0),
      named(1, "ODP", "2026/2027", "Programiranje", 0),
      named(2, "BP", "2026/2027", "Baze", 1),
    ];
    expect(sortCourses(groupCourses(list)).map((course) => course.latest.id)).toEqual([1, 9]);
  });
});

describe("followingAcademicYear", () => {
  it("moves both years up by one", () => {
    expect(followingAcademicYear("2026/2027")).toBe("2027/2028");
  });

  it("refuses labels that are not an academic year", () => {
    expect(followingAcademicYear("2026")).toBeNull();
    expect(followingAcademicYear("2026/2028")).toBeNull();
  });
});

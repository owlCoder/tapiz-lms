/**
 * A subject is one row per academic year. To the teaching staff the rows that share a code and a
 * study programme are one course with several years, and the newest year is the one they work in.
 */
export interface CourseYear {
  id: number;
  code: string;
  smer?: string | null;
  academicYear: string;
  isActive?: boolean;
  sortOrder?: number;
  name?: string;
}

export interface Course<T extends CourseYear> {
  key: string;
  /** Newest first. */
  years: T[];
  /** The year to open: the newest one in use, or the newest at all when every year is archived. */
  latest: T;
}

export function courseKey(subject: CourseYear): string {
  const code = subject.code.trim().toLowerCase();
  // A subject without a code cannot be matched to its other years.
  return code ? `${code}|${(subject.smer ?? "").trim().toLowerCase()}` : `#${subject.id}`;
}

/** The courses in the order their first subject appears in the list. */
export function groupCourses<T extends CourseYear>(subjects: readonly T[]): Course<T>[] {
  const byKey = new Map<string, T[]>();
  for (const subject of subjects) {
    const key = courseKey(subject);
    byKey.set(key, [...(byKey.get(key) ?? []), subject]);
  }
  return [...byKey].map(([key, rows]) => {
    const years = [...rows].sort((a, b) => b.academicYear.localeCompare(a.academicYear) || b.id - a.id);
    return { key, years, latest: years.find((year) => year.isActive !== false) ?? years[0]! };
  });
}

/**
 * The order set by dragging, then by name as the server does. A year that was just made has no
 * place of its own yet, so the course keeps the one its other years have.
 */
export function sortCourses<T extends CourseYear>(courses: readonly Course<T>[]): Course<T>[] {
  const place = (course: Course<T>) => Math.max(...course.years.map((year) => year.sortOrder ?? 0));
  return [...courses].sort((a, b) => place(a) - place(b) || (a.latest.name ?? "").localeCompare(b.latest.name ?? ""));
}

/** The course that holds the subject, if the list has it. */
export function courseOf<T extends CourseYear>(subjects: readonly T[], subjectId: number | null): Course<T> | undefined {
  return groupCourses(subjects).find((course) => course.years.some((year) => year.id === subjectId));
}

/** One subject per course, for lists where picking an older year makes no sense. */
export function latestYears<T extends CourseYear>(subjects: readonly T[], keepId?: number | null): T[] {
  return groupCourses(subjects).map((course) => course.years.find((year) => year.id === keepId) ?? course.latest);
}

/** "2026/2027" after "2025/2026"; null for a label that is not two consecutive years. */
export function followingAcademicYear(academicYear: string): string | null {
  const match = /^(\d{4})\/(\d{4})$/.exec(academicYear);
  if (!match || Number(match[2]) !== Number(match[1]) + 1) return null;
  return `${Number(match[1]) + 1}/${Number(match[2]) + 1}`;
}

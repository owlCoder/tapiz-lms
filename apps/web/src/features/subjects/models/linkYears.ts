import type { Course, CourseYear } from "../../../shared/models/courses";

const plain = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");

/** Other entries that may be this course under another code: those with the same name come first. */
export function linkCandidates<T extends CourseYear & { name: string }>(target: Course<T>, courses: readonly Course<T>[]) {
  const name = plain(target.latest.name);
  return courses
    .filter((course) => course.key !== target.key)
    .map((course) => ({ course, sameName: plain(course.latest.name) === name }))
    .sort((a, b) => Number(b.sameName) - Number(a.sameName));
}

/** A course has one subject per academic year, so an entry that repeats a year cannot join it. */
export function repeatsYear<T extends CourseYear>(course: Course<T>, joined: readonly Course<T>[]) {
  const taken = new Set(joined.flatMap((item) => item.years.map((year) => year.academicYear)));
  return course.years.some((year) => taken.has(year.academicYear));
}

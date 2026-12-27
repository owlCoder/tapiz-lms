import type { Student } from "../shared/models/Student";

export const fullName = (student: Pick<Student, "firstName" | "lastName">) => `${student.lastName} ${student.firstName}`;

export const indexLabel = (student: Pick<Student, "smer" | "indexNumber" | "enrollmentYear">) =>
  `${student.smer} ${student.indexNumber}/${student.enrollmentYear}`;

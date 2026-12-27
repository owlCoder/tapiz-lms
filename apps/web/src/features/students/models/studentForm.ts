import type { Student } from "../../../shared/models/Student";
import type { AddStudentForm } from "../components/add-student-modal/types";

/** The fields that adding and editing a student have in common. */
export type StudentFields = Omit<AddStudentForm, "password">;

export const toStudentFields = (student: Student): StudentFields => ({
  firstName: student.firstName,
  lastName: student.lastName,
  email: student.email,
  smer: student.smer,
  indexNumber: String(student.indexNumber),
  enrollmentYear: String(student.enrollmentYear),
  grupa: student.grupa != null ? String(student.grupa) : "",
});

/** The i18n key of the first thing wrong with the fields, or null. */
export function studentFieldsError(fields: StudentFields): string | null {
  if (!fields.firstName.trim()) return "students.edit.errFirstName";
  if (!fields.lastName.trim()) return "students.edit.errLastName";
  if (!fields.email.trim()) return "students.edit.errEmail";
  if (!/^\S+@\S+\.\S+$/.test(fields.email.trim())) return "students.edit.errEmailFormat";
  if (!fields.smer.trim()) return "students.edit.errMajor";
  if (!fields.indexNumber) return "students.edit.errIndex";
  if (Number.isNaN(Number(fields.indexNumber))) return "students.edit.errIndexNum";
  if (!fields.enrollmentYear) return "students.edit.errYear";
  const year = Number(fields.enrollmentYear);
  if (Number.isNaN(year)) return "students.edit.errYearNum";
  if (year < 2000 || year > new Date().getFullYear()) return "students.edit.errYearRange";
  if (fields.grupa.trim()) {
    const group = Number(fields.grupa);
    if (!Number.isInteger(group) || group < 1 || group > 100) return "students.edit.errGroup";
  }
  return null;
}

export const toStudentUpdate = (fields: StudentFields, isActive: boolean): Partial<Student> => ({
  firstName: fields.firstName.trim(),
  lastName: fields.lastName.trim(),
  email: fields.email.trim(),
  smer: fields.smer.trim(),
  indexNumber: Number(fields.indexNumber),
  enrollmentYear: Number(fields.enrollmentYear),
  isActive,
  grupa: fields.grupa.trim() ? Number(fields.grupa) : null,
});

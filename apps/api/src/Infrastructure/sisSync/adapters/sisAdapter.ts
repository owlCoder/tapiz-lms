export interface SisEnrollmentRecord {
  externalId: string;
  subjectExternalId?: string;
  subjectId?: number;
}

export interface SisStudentRecord {
  externalId: string;
  firstName: string;
  lastName: string;
  email: string;
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
  grupa?: number | null;
  active?: boolean;
  enrollments?: SisEnrollmentRecord[];
}

export interface SisRosterPage { students: SisStudentRecord[]; cursor: string | null; }

export interface SisAdapter {
  test(): Promise<SisRosterPage>;
  fetch(since?: string | null): Promise<SisRosterPage>;
}

export function normalizeStudent(value: Record<string, unknown>, fieldMapping: Record<string, string> = {}): SisStudentRecord | null {
  const read = (key: string): unknown => value[fieldMapping[key] ?? key];
  const externalId = String(read("externalId") ?? read("id") ?? "").trim();
  const firstName = String(read("firstName") ?? read("firstname") ?? "").trim();
  const lastName = String(read("lastName") ?? read("lastname") ?? "").trim();
  const email = String(read("email") ?? "").trim().toLowerCase();
  const smer = String(read("smer") ?? read("program") ?? "").trim().toUpperCase();
  const indexNumber = Number(read("indexNumber") ?? read("indexnumber"));
  const enrollmentYear = Number(read("enrollmentYear") ?? read("enrollmentyear"));
  if (!externalId || !firstName || !lastName || !email || !smer || !Number.isInteger(indexNumber) || !Number.isInteger(enrollmentYear)) return null;
  const rawGroup = read("grupa");
  const grupa = rawGroup == null || rawGroup === "" ? null : Number(rawGroup);
  const rawEnrollmentValue = read("enrollments");
  const rawEnrollments: unknown[] = Array.isArray(rawEnrollmentValue) ? rawEnrollmentValue : [];
  const enrollments = rawEnrollments.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const record = entry as Record<string, unknown>;
    const id = String(record.externalId ?? record.id ?? record.subjectExternalId ?? "").trim();
    if (!id) return [];
    const subjectId = Number(record.subjectId);
    const normalized: SisEnrollmentRecord = { externalId: id };
    if (record.subjectExternalId != null) normalized.subjectExternalId = String(record.subjectExternalId);
    if (Number.isInteger(subjectId) && subjectId > 0) normalized.subjectId = subjectId;
    return [normalized];
  });
  return { externalId, firstName, lastName, email, smer, indexNumber, enrollmentYear, grupa: Number.isInteger(grupa) ? grupa : null, active: read("active") !== false, enrollments };
}

export function normalizeRoster(values: unknown[], fieldMapping: Record<string, string> = {}): SisRosterPage {
  return { students: values.flatMap((value) => value && typeof value === "object" ? (normalizeStudent(value as Record<string, unknown>, fieldMapping) ?? []) : []), cursor: null };
}

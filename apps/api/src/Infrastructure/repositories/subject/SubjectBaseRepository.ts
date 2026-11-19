import { eq, and, asc, sql, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { subjects, assistants, subjectAssistants, studentSubjects } from "../../db/schema";
import { Subject } from "../../../Domain/models/Subject";
import { Assistant } from "../../../Domain/models/Assistant";
import { ISubjectBaseRepository, type SubjectRelatedUserIds } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

// Safe subset — never read passwordHash / totpSecret for display
//
// Anything added here reaches API responses: `respond()` validates the payload against the
// contract's schema but sends the original object, so a closed schema does NOT strip extra
// keys. Authorization data belongs in a dedicated lookup (see `findFacultyIdById`), not here.
const ASSISTANT_SAFE_COLS = {
  id: assistants.id,
  firstName: assistants.firstName,
  lastName: assistants.lastName,
  email: assistants.email,
  isActive: assistants.isActive,
};

type AssistantSafe = Pick<typeof assistants.$inferSelect, "id" | "firstName" | "lastName" | "email" | "isActive">;

function rowToAssistant(row: AssistantSafe): Assistant {
  return Object.assign(new Assistant(), row);
}

function rowToSubject(row: typeof subjects.$inferSelect, assistant?: AssistantSafe): Subject {
  const s = new Subject();
  s.id                  = row.id;
  s.name                = row.name;
  s.code                = row.code;
  s.academicYear        = row.academicYear;
  s.sortOrder           = row.sortOrder;
  s.absenceThreshold    = row.absenceThreshold;
  s.sessionTypeLimits   = (row.sessionTypeLimits as Record<string, number>) ?? {};
  s.minAttendancePct    = row.minAttendancePct;
  s.qrRotateIntervalSec = row.qrRotateIntervalSec;
  s.isActive            = row.isActive;
  s.allowSelfEnrollment = row.allowSelfEnrollment;
  s.enrollCode          = row.enrollCode;
  s.smer                = row.smer;
  s.createdAt           = row.createdAt;
  s.departmentId        = row.departmentId;
  s.weeklyHours         = (row.weeklyHours as Record<string, number>) ?? {};
  s.studyProgramId      = row.studyProgramId;
  if (assistant) s.assistant = rowToAssistant(assistant);
  return s;
}

export class SubjectBaseRepository implements ISubjectBaseRepository {
  constructor(private readonly db: Db) {}

  findRelatedUserIds(subjectIds: number[]): Promise<Result<SubjectRelatedUserIds>> {
    return repoTry("SubjectBaseRepository.findRelatedUserIds", MessageCode.INTERNAL_ERROR, async () => {
      if (!subjectIds.length) return { assistantIds: [], studentIds: [] };
      // One bounded query for owners, collaborators and every enrolled student,
      // including inactive accounts. Reordering may affect several subjects at once.
      const rows = await this.db.select({ kind: sql<string>`'assistant'`, id: subjects.assistant_id })
        .from(subjects).where(inArray(subjects.id, subjectIds))
        .union(this.db.select({ kind: sql<string>`'assistant'`, id: subjectAssistants.assistant_id })
          .from(subjectAssistants).where(inArray(subjectAssistants.subject_id, subjectIds)))
        .union(this.db.select({ kind: sql<string>`'student'`, id: studentSubjects.student_id })
          .from(studentSubjects).where(inArray(studentSubjects.subject_id, subjectIds)));
      return {
        assistantIds: rows.filter(row => row.kind === "assistant").map(row => Number(row.id)),
        studentIds: rows.filter(row => row.kind === "student").map(row => Number(row.id)),
      };
    });
  }

  findAll(): Promise<Result<Subject[]>> {
    return repoTry("SubjectBaseRepository.findAll", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ subject: subjects, assistant: ASSISTANT_SAFE_COLS })
        .from(subjects).leftJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .orderBy(asc(subjects.name));
      return rows.map(r => rowToSubject(r.subject, r.assistant ?? undefined));
    });
  }

  findAllByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    return repoTry("SubjectBaseRepository.findAllByAssistant", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(subjects)
        .where(and(eq(subjects.assistant_id, assistantId), eq(subjects.isActive, true)))
        .orderBy(asc(subjects.sortOrder), asc(subjects.name));
      return rows.map(r => rowToSubject(r));
    });
  }

  findById(id: number): Promise<Result<Subject | null>> {
    return repoTry("SubjectBaseRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ subject: subjects, assistant: ASSISTANT_SAFE_COLS })
        .from(subjects).leftJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(subjects.id, id)).limit(1);
      if (!rows[0]) return null;
      return rowToSubject(rows[0].subject, rows[0].assistant ?? undefined);
    });
  }

  findByCode(code: string): Promise<Result<Subject | null>> {
    return repoTry("SubjectBaseRepository.findByCode", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(subjects).where(eq(subjects.code, code)).limit(1);
      return rows[0] ? rowToSubject(rows[0]) : null;
    });
  }

  findByCodeYearSmer(code: string, academicYear: string, smer: string): Promise<Result<Subject | null>> {
    return repoTry("SubjectBaseRepository.findByCodeYearSmer", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(subjects)
        .where(and(
          eq(subjects.code, code),
          eq(subjects.academicYear, academicYear),
          eq(subjects.smer, smer),
        )).limit(1);
      return rows[0] ? rowToSubject(rows[0]) : null;
    });
  }

  findByEnrollCode(enrollCode: string): Promise<Result<Subject | null>> {
    return repoTry("SubjectBaseRepository.findByEnrollCode", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ subject: subjects, assistant: ASSISTANT_SAFE_COLS })
        .from(subjects).leftJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(subjects.enrollCode, enrollCode)).limit(1);
      if (!rows[0]) return null;
      return rowToSubject(rows[0].subject, rows[0].assistant ?? undefined);
    });
  }

  setEnrollCode(subjectId: number, enrollCode: string): Promise<Result<Subject>> {
    return repoTry("SubjectBaseRepository.setEnrollCode", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, subjects, { enrollCode }, eq(subjects.id, subjectId));
      return rowToSubject(row);
    });
  }

  async save(data: Partial<Subject>): Promise<Result<Subject>> {
    const assistantId = data.assistant?.id ?? (data as unknown as { assistant_id?: number }).assistant_id;
    if (!assistantId) return ErrCode(MessageCode.ASSISTANT_REQUIRED);

    try {
      const insert: typeof subjects.$inferInsert = {
        name: data.name!, code: data.code!,
        academicYear: data.academicYear ?? "",
        sortOrder: data.sortOrder ?? 0,
        absenceThreshold: data.absenceThreshold ?? 5,
        sessionTypeLimits: data.sessionTypeLimits ?? {},
        minAttendancePct: data.minAttendancePct ?? null,
        qrRotateIntervalSec: data.qrRotateIntervalSec ?? null,
        isActive: data.isActive ?? true,
        allowSelfEnrollment: data.allowSelfEnrollment ?? false,
        smer: data.smer ?? "PR",
        assistant_id: assistantId,
        departmentId: data.departmentId ?? null,
        weeklyHours: data.weeklyHours ?? {},
        studyProgramId: data.studyProgramId ?? null,
      };
      const row = await insertAndReturn(this.db, subjects, insert);
      const result = rowToSubject(row);
      if (data.assistant) result.assistant = data.assistant;
      return Ok(result);
    } catch (e) {
      getAppLogger().error("[SubjectBaseRepository.save]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  update(subject: Subject): Promise<Result<Subject>> {
    return repoTry("SubjectBaseRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, subjects, {
        name: subject.name, code: subject.code,
        academicYear: subject.academicYear, sortOrder: subject.sortOrder,
        absenceThreshold: subject.absenceThreshold,
        sessionTypeLimits: subject.sessionTypeLimits,
        minAttendancePct: subject.minAttendancePct,
        qrRotateIntervalSec: subject.qrRotateIntervalSec,
        isActive: subject.isActive,
        allowSelfEnrollment: subject.allowSelfEnrollment,
        departmentId: subject.departmentId,
        weeklyHours: subject.weeklyHours,
        studyProgramId: subject.studyProgramId,
        // smer intentionally excluded — immutable after creation
      }, eq(subjects.id, subject.id));
      const result = rowToSubject(row);
      result.assistant = subject.assistant;
      return result;
    });
  }

  findByFaculty(facultyId: number, studyProgramId?: number): Promise<Result<Pick<Subject, "id" | "name" | "code" | "isActive" | "departmentId" | "assistant_id" | "weeklyHours" | "studyProgramId">[]>> {
    return repoTry("SubjectBaseRepository.findByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const conditions = [eq(assistants.facultyId, facultyId)];
      if (studyProgramId != null) conditions.push(eq(subjects.studyProgramId, studyProgramId));
      const rows = await this.db
        .select({
          id: subjects.id, name: subjects.name, code: subjects.code,
          isActive: subjects.isActive, departmentId: subjects.departmentId,
          assistant_id: subjects.assistant_id, weeklyHours: subjects.weeklyHours,
          studyProgramId: subjects.studyProgramId,
        })
        .from(subjects)
        .innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(and(...conditions))
        .orderBy(asc(subjects.name));
      return rows.map((r) => ({ ...r, weeklyHours: (r.weeklyHours as Record<string, number>) ?? {} }));
    });
  }

  updateDepartment(subjectId: number, departmentId: number | null): Promise<Result<void>> {
    return repoTry("SubjectBaseRepository.updateDepartment", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(subjects).set({ departmentId }).where(eq(subjects.id, subjectId));
      return;
    });
  }

  findInactiveByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    return repoTry("SubjectBaseRepository.findInactiveByAssistant", MessageCode.INTERNAL_ERROR, async () => {
      const [owned, coOwned] = await Promise.all([
        this.db.select({ subject: subjects })
          .from(subjects)
          .where(and(eq(subjects.isActive, false), eq(subjects.assistant_id, assistantId))),
        this.db.select({ subject: subjects })
          .from(subjects)
          .innerJoin(subjectAssistants, and(eq(subjectAssistants.subject_id, subjects.id), eq(subjectAssistants.assistant_id, assistantId)))
          .where(eq(subjects.isActive, false)),
      ]);
      const seen = new Set<number>();
      const results: Subject[] = [];
      for (const { subject } of [...owned, ...coOwned]) {
        if (!seen.has(subject.id)) { seen.add(subject.id); results.push(rowToSubject(subject)); }
      }
      return results;
    });
  }

  async reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>> {
    if (orderedIds.length === 0) return Ok(undefined);
    try {
      // The THEN ordinals are integer parameters in MySQL, so this CASE remains numeric.
      const caseExpr = sql`CASE ${sql.join(
        orderedIds.map((id, i) => sql`WHEN ${subjects.id} = ${id} THEN ${i}`),
        sql` `,
      )} END`;
      await this.db.update(subjects)
        .set({ sortOrder: caseExpr })
        .where(and(inArray(subjects.id, orderedIds), eq(subjects.assistant_id, assistantId)));
      return Ok(undefined);
    } catch (e) {
      getAppLogger().error("[SubjectBaseRepository.reorder]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async findFacultyIdById(subjectId: number): Promise<Result<number | null>> {
    // A subject has no faculty column; the owning assistant's faculty is what places it in an
    // institution. Kept as its own query rather than a column on the subject model: anything
    // loaded into that model reaches API responses, and this is authorization data.
    try {
      const rows = await this.db
        .select({ facultyId: assistants.facultyId })
        .from(subjects)
        .innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(subjects.id, subjectId))
        .limit(1);
      return Ok(rows[0]?.facultyId ?? null);
    } catch (e) {
      getAppLogger().error("[SubjectBaseRepository.findFacultyIdById]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }
}

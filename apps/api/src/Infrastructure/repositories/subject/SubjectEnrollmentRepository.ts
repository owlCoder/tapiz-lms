import { eq, and, or, asc, count, not, inArray, SQL } from "drizzle-orm";
import { ilike } from "../shared/mysqlSearch";
import type { Db } from "../../db/index";
import { subjects, students, studentSubjects, assistants } from "../../db/schema";
import { Subject } from "../../../Domain/models/Subject";
import { Student } from "../../../Domain/models/Student";
import { StudentSubject } from "../../../Domain/models/StudentSubject";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { StudentAvailabilityFiltersDto } from "../../../Domain/dto/subject/StudentAvailabilityFiltersDto";
import { MessageCode } from "../../../shared/errorCode";
import { isDuplicateKeyError } from "../../../shared/databaseErrors";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { repoTry } from "../repoTry";
import { insertAndReturn } from "../shared/mysqlWrites";

export class SubjectEnrollmentRepository implements ISubjectEnrollmentRepository {
  constructor(private readonly db: Db) {}

  findEnrollment(studentId: number, subjectId: number): Promise<Result<StudentSubject | null>> {
    return repoTry("SubjectEnrollmentRepository.findEnrollment", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(studentSubjects)
        .where(and(eq(studentSubjects.student_id, studentId), eq(studentSubjects.subject_id, subjectId))).limit(1);
      if (!rows[0]) return null;
      const ss = Object.assign(new StudentSubject(), rows[0]);
      return ss;
    });
  }

  findStudentSubjects(studentId: number): Promise<Result<Subject[]>> {
    return repoTry("SubjectEnrollmentRepository.findStudentSubjects", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ subject: subjects })
        .from(studentSubjects)
        .innerJoin(subjects, eq(studentSubjects.subject_id, subjects.id))
        .where(eq(studentSubjects.student_id, studentId));
      return rows.map(r => Object.assign(new Subject(), r.subject));
    });
  }

  findSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> {
    return repoTry("SubjectEnrollmentRepository.findSubjectStudents", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({
        id: studentSubjects.id,
        enrolledAt: studentSubjects.enrolledAt,
        studentId: students.id,
        studentSmer: students.smer,
        studentIndexNumber: students.indexNumber,
        studentEnrollmentYear: students.enrollmentYear,
        studentLastName: students.lastName,
        studentFirstName: students.firstName,
        studentGrupa: students.grupa,
      })
        .from(studentSubjects)
        .innerJoin(students, eq(studentSubjects.student_id, students.id))
        .where(eq(studentSubjects.subject_id, subjectId))
        .orderBy(asc(studentSubjects.enrolledAt));
      return rows.map(r => {
        const ss = new StudentSubject();
        ss.id = r.id;
        ss.enrolledAt = r.enrolledAt;
        const st = new Student();
        st.id = r.studentId; st.smer = r.studentSmer; st.indexNumber = r.studentIndexNumber;
        st.enrollmentYear = r.studentEnrollmentYear; st.lastName = r.studentLastName;
        st.firstName = r.studentFirstName; st.grupa = r.studentGrupa ?? null;
        ss.student = st;
        return ss;
      });
    });
  }

  async findSubjectStudentsPaged(
    subjectId: number,
    query: PageQuery,
    { smer, enrollmentYear, search }: StudentAvailabilityFiltersDto,
  ): Promise<Result<PageResult<StudentSubject>>> {
    try {
      const conditions: SQL[] = [eq(studentSubjects.subject_id, subjectId)];
      if (smer) conditions.push(eq(students.smer, smer));
      if (enrollmentYear) conditions.push(eq(students.enrollmentYear, enrollmentYear));
      if (search?.trim()) {
        // Allow multi-word names in either order and email searches in subject rosters.
        const terms = search.trim().toLowerCase().split(/\s+/);
        conditions.push(and(...terms.map((word) => {
          const term = `%${word}%`;
          return or(ilike(students.lastName, term), ilike(students.firstName, term), ilike(students.email, term));
        }))!);
      }
      const where = and(...conditions)!;

      const [[{ total }], rows] = await Promise.all([
        this.db.select({ total: count() })
          .from(studentSubjects)
          .innerJoin(students, eq(studentSubjects.student_id, students.id))
          .where(where),
        this.db.select({
          id: studentSubjects.id,
          enrolledAt: studentSubjects.enrolledAt,
          studentId: students.id,
          studentSmer: students.smer,
          studentIndexNumber: students.indexNumber,
          studentEnrollmentYear: students.enrollmentYear,
          studentLastName: students.lastName,
          studentFirstName: students.firstName,
          studentGrupa: students.grupa,
        })
          .from(studentSubjects)
          .innerJoin(students, eq(studentSubjects.student_id, students.id))
          .where(where)
          .orderBy(asc(students.lastName), asc(students.firstName), asc(students.indexNumber), asc(students.id))
          .limit(query.limit).offset((query.page - 1) * query.limit),
      ]);

      return Ok({
        data: rows.map(r => {
          const ss = new StudentSubject();
          ss.id = r.id;
          ss.enrolledAt = r.enrolledAt;
          const st = new Student();
          st.id = r.studentId; st.smer = r.studentSmer; st.indexNumber = r.studentIndexNumber;
          st.enrollmentYear = r.studentEnrollmentYear; st.lastName = r.studentLastName;
          st.firstName = r.studentFirstName; st.grupa = r.studentGrupa ?? null;
          ss.student = st;
          return ss;
        }),
        total: Number(total), page: query.page, limit: query.limit,
        totalPages: Math.ceil(Number(total) / query.limit),
      });
    } catch (e) {
      getAppLogger().error("[SubjectEnrollmentRepository.findSubjectStudentsPaged]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async findAvailableStudentsPaged(
    subjectId: number,
    query: PageQuery,
    { smer, enrollmentYear, search }: StudentAvailabilityFiltersDto,
  ): Promise<Result<PageResult<Student>>> {
    try {
      const enrolled = this.db.select({ id: studentSubjects.student_id }).from(studentSubjects)
        .where(eq(studentSubjects.subject_id, subjectId));

      // Candidates are limited to the subject's own faculty, taken from its owning assistant.
      // Without this the picker offers every active student in the installation, exposing other
      // faculties' names, index numbers and programmes to any assistant who opens it — and
      // letting them enrol someone who has no relationship to their institution.
      const subjectFaculty = this.db.select({ facultyId: assistants.facultyId })
        .from(subjects)
        .innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(subjects.id, subjectId));

      const conditions: SQL[] = [
        eq(students.isActive, true),
        eq(students.isApproved, true),
        not(inArray(students.id, enrolled)),
        inArray(students.facultyId, subjectFaculty),
      ];
      if (smer) conditions.push(eq(students.smer, smer));
      if (enrollmentYear) conditions.push(eq(students.enrollmentYear, enrollmentYear));
      if (search?.trim()) {
        // Allow multi-word names in either order and email searches in subject rosters.
        const terms = search.trim().toLowerCase().split(/\s+/);
        conditions.push(and(...terms.map((word) => {
          const term = `%${word}%`;
          return or(ilike(students.lastName, term), ilike(students.firstName, term), ilike(students.email, term));
        }))!);
      }
      const where = and(...conditions)!;

      const [[{ total }], rows] = await Promise.all([
        this.db.select({ total: count() }).from(students).where(where),
        this.db.select({
          id: students.id, smer: students.smer, indexNumber: students.indexNumber,
          enrollmentYear: students.enrollmentYear, lastName: students.lastName, firstName: students.firstName,
        }).from(students).where(where)
          .orderBy(asc(students.lastName), asc(students.firstName), asc(students.indexNumber), asc(students.id))
          .limit(query.limit).offset((query.page - 1) * query.limit),
      ]);

      return Ok({
        data: rows.map(r => Object.assign(new Student(), r)),
        total: Number(total), page: query.page, limit: query.limit,
        totalPages: Math.ceil(Number(total) / query.limit),
      });
    } catch (e) {
      getAppLogger().error("[SubjectEnrollmentRepository.findAvailableStudents]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  findBrowsableSubjects(studentId: number, studentSmer: string, facultyId?: number): Promise<Result<Subject[]>> {
    return repoTry("SubjectEnrollmentRepository.findBrowsableSubjects", MessageCode.INTERNAL_ERROR, async () => {
      const enrolled = this.db.select({ id: studentSubjects.subject_id }).from(studentSubjects)
        .where(eq(studentSubjects.student_id, studentId));

      if (facultyId != null) {
        // Filter po asistentima koji su vezani za isti fakultet
        const facultyAssistants = this.db
          .select({ id: assistants.id })
          .from(assistants)
          .where(eq(assistants.facultyId, facultyId));

        const rows = await this.db.select().from(subjects)
          .where(and(
            eq(subjects.isActive, true),
            eq(subjects.allowSelfEnrollment, true),
            not(inArray(subjects.id, enrolled)),
            inArray(subjects.assistant_id, facultyAssistants),
          ))
          .orderBy(asc(subjects.name));
        return rows.map(r => Object.assign(new Subject(), r));
      }

      // Staro ponašanje za studente bez fakulteta
      const rows = await this.db.select().from(subjects)
        .where(and(
          eq(subjects.isActive, true),
          eq(subjects.allowSelfEnrollment, true),
          not(inArray(subjects.id, enrolled)),
          eq(subjects.smer, studentSmer),
        ))
        .orderBy(asc(subjects.name));
      return rows.map(r => Object.assign(new Subject(), r));
    });
  }

  async enrollStudent(studentId: number, subjectId: number): Promise<Result<StudentSubject>> {
    try {
      const row = await insertAndReturn(this.db, studentSubjects, { student_id: studentId, subject_id: subjectId });
      const ss = Object.assign(new StudentSubject(), row);
      return Ok(ss);
    } catch (e: unknown) {
      if (isDuplicateKeyError(e)) {
        return ErrCode(MessageCode.STUDENT_ALREADY_ENROLLED);
      }
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }

  enrollStudentsBulk(studentIds: number[], subjectId: number): Promise<Result<{ enrolled: number[]; duplicates: number[] }>> {
    return repoTry("SubjectEnrollmentRepository.enrollStudentsBulk", MessageCode.INTERNAL_ERROR, async () => {
      const existing = await this.db
        .select({ student_id: studentSubjects.student_id })
        .from(studentSubjects)
        .where(and(eq(studentSubjects.subject_id, subjectId), inArray(studentSubjects.student_id, studentIds)));
      const duplicates = new Set(existing.map(r => r.student_id));
      const toInsert = studentIds.filter(id => !duplicates.has(id));
      if (toInsert.length > 0) {
        await this.db.insert(studentSubjects).values(toInsert.map(id => ({ student_id: id, subject_id: subjectId })));
      }
      return { enrolled: toInsert, duplicates: [...duplicates] };
    });
  }

  unenrollStudent(studentId: number, subjectId: number): Promise<Result<void>> {
    return repoTry("SubjectEnrollmentRepository.unenrollStudent", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(studentSubjects).where(and(eq(studentSubjects.student_id, studentId), eq(studentSubjects.subject_id, subjectId)));
      return;
    });
  }
}

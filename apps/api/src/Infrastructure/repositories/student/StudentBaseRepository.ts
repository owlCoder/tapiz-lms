import { eq, and, asc, desc, or, sql, count, countDistinct, inArray, SQL } from "drizzle-orm";
import { ilike } from "../shared/mysqlSearch";
import type { Db } from "../../db/index";
import { students, studentSubjects, subjectAssistants, assistants } from "../../db/schema";
import { Student } from "../../../Domain/models/Student";
import { DigestCadence, toDigestCadence } from "../../../Domain/models/DigestCadence";
import { IStudentBaseRepository, StudentFilterOptions, type StudentApprovalOutcome, type StudentApprover } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { MessageCode } from "../../../shared/errorCode";
import { isForeignKeyError } from "../../../shared/databaseErrors";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { indexKey } from "../../../shared/studentIdentity";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

const PUBLIC_COLS = {
  id: students.id, smer: students.smer, indexNumber: students.indexNumber,
  enrollmentYear: students.enrollmentYear, lastName: students.lastName,
  firstName: students.firstName, email: students.email,
  isActive: students.isActive, isApproved: students.isApproved,
  createdAt: students.createdAt, grupa: students.grupa,
  universityId: students.universityId, facultyId: students.facultyId,
};

function rowToStudent(row: object): Student {
  return Object.assign(new Student(), row);
}

export class StudentBaseRepository implements IStudentBaseRepository {
  constructor(private readonly db: Db) {}

  findAll(): Promise<Result<Student[]>> {
    return repoTry("StudentBaseRepository.findAll", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select(PUBLIC_COLS).from(students)
        .orderBy(asc(students.indexNumber), asc(students.lastName), asc(students.firstName));
      return rows.map(rowToStudent);
    });
  }

  findAllPaged(query: PageQuery, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc", universityId?: number, facultyId?: number, approvedOnly = true): Promise<Result<PageResult<Student>>> {
    return repoTry("StudentBaseRepository.findAllPaged", MessageCode.INTERNAL_ERROR, async () => {
      const conditions: ReturnType<typeof eq>[] = approvedOnly ? [eq(students.isApproved, true)] : [];
      if (universityId) conditions.push(eq(students.universityId, universityId));
      if (facultyId) conditions.push(eq(students.facultyId, facultyId));
      if (smer?.trim()) conditions.push(eq(students.smer, smer.trim().toUpperCase()));
      if (enrollmentYear) conditions.push(eq(students.enrollmentYear, enrollmentYear));

      let searchCondition: SQL | undefined = undefined;
      if (search?.trim()) {
        const trimmed = search.trim().toLowerCase();
        const fullMatch = trimmed.match(/^(\w+)?\s*(\d+)\/(\d{4})$/);
        if (fullMatch) {
          const searchSmer = fullMatch[1]?.toUpperCase();
          const indexNum = parseInt(fullMatch[2], 10);
          const searchYear = parseInt(fullMatch[3], 10);
          const parts: SQL[] = [eq(students.indexNumber, indexNum), eq(students.enrollmentYear, searchYear)];
          if (searchSmer) parts.push(eq(students.smer, searchSmer));
          searchCondition = and(...parts);
        } else if (/^\w*\s*\d+$/.test(trimmed)) {
          const parts = trimmed.split(/\s+/);
          const searchSmer = parts.length === 2 ? parts[0].toUpperCase() : undefined;
          const prefix = parts.length === 2 ? parts[1] : parts[0];
          const castCond = sql`CAST(${students.indexNumber} AS CHAR) LIKE ${prefix + "%"}`;
          searchCondition = searchSmer ? and(castCond, eq(students.smer, searchSmer)) : castCond;
        } else {
          // Match each word against any searchable identity field so both
          // "Marko Petrović" and "Petrović Marko" find the same student.
          searchCondition = and(...trimmed.split(/\s+/).map((word) => {
            const term = `%${word}%`;
            return or(ilike(students.lastName, term), ilike(students.firstName, term), ilike(students.email, term));
          }));
        }
      }

      const allConds = [...conditions, ...(searchCondition ? [searchCondition] : [])];
      const where = allConds.length > 0 ? and(...allConds) : undefined;

      const orderFn = sortDir === "desc" ? desc : asc;
      const primaryOrder = sortField === "indexNumber" ? orderFn(students.indexNumber)
        : sortField === "grupa" ? orderFn(students.grupa)
        : sortField === "isActive" ? orderFn(students.isActive)
        : orderFn(students.lastName);
      const secondaryOrder = sortField === "indexNumber" ? asc(students.lastName) : asc(students.firstName);

      const [[{ total }], rows] = await Promise.all([
        this.db.select({ total: count() }).from(students).where(where),
        this.db.select(PUBLIC_COLS).from(students).where(where)
          .orderBy(primaryOrder, secondaryOrder, asc(students.id))
          .limit(query.limit).offset((query.page - 1) * query.limit),
      ]);

      return { data: rows.map(rowToStudent), total: Number(total), page: query.page, limit: query.limit, totalPages: Math.ceil(Number(total) / query.limit) };
    });
  }

  findFilterOptions(facultyId: number): Promise<Result<StudentFilterOptions>> {
    return repoTry("StudentBaseRepository.findFilterOptions", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({
        smer: students.smer,
        enrollmentYear: students.enrollmentYear,
      }).from(students).where(and(
        eq(students.facultyId, facultyId),
        eq(students.isApproved, true),
      ));

      const smerOptions = Array.from(new Set(
        rows.map((row) => row.smer?.trim()).filter((value): value is string => Boolean(value)),
      )).sort((a, b) => a.localeCompare(b));

      const enrollmentYearOptions = Array.from(new Set(
        rows.map((row) => row.enrollmentYear).filter((value): value is number => typeof value === "number"),
      )).sort((a, b) => b - a);

      return { smerOptions, enrollmentYearOptions };
    });
  }

  async findFacultyIdsByIds(ids: number[]): Promise<Result<Map<number, number | null>>> {
    if (ids.length === 0) return Ok(new Map());
    try {
      const rows = await this.db
        .select({ id: students.id, facultyId: students.facultyId })
        .from(students)
        .where(inArray(students.id, ids));
      return Ok(new Map(rows.map((r) => [r.id, r.facultyId ?? null])));
    } catch (e) {
      getAppLogger().error("[StudentBaseRepository.findFacultyIdsByIds]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  findById(id: number): Promise<Result<Student>> {
    return repoTry("StudentBaseRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({
        id: students.id, smer: students.smer, indexNumber: students.indexNumber,
        enrollmentYear: students.enrollmentYear, lastName: students.lastName,
        firstName: students.firstName, email: students.email, grupa: students.grupa,
        universityId: students.universityId, facultyId: students.facultyId,
      }).from(students).where(eq(students.id, id)).limit(1);
      if (!rows[0]) return ErrCode(MessageCode.STUDENT_NOT_FOUND);
      return rowToStudent(rows[0]);
    });
  }

  findByIdFull(id: number): Promise<Result<Student>> {
    return repoTry("StudentBaseRepository.findByIdFull", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(students).where(eq(students.id, id)).limit(1);
      if (!rows[0]) return ErrCode(MessageCode.STUDENT_NOT_FOUND);
      return rowToStudent(rows[0]);
    });
  }

  findByEmail(email: string): Promise<Result<Student | null>> {
    return repoTry("StudentBaseRepository.findByEmail", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(students).where(eq(students.email, email)).limit(1);
      return rows[0] ? rowToStudent(rows[0]) : null;
    });
  }

  findByIndexNumber(smer: string, indexNumber: number, enrollmentYear: number): Promise<Result<Student | null>> {
    return repoTry("StudentBaseRepository.findByIndexNumber", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(students)
        .where(and(eq(students.smer, smer), eq(students.indexNumber, indexNumber), eq(students.enrollmentYear, enrollmentYear))).limit(1);
      return rows[0] ? rowToStudent(rows[0]) : null;
    });
  }

  findRegistrationConflicts(email: string, smer: string, indexNumber: number, enrollmentYear: number): Promise<Result<{ emailTaken: boolean; indexTaken: boolean }>> {
    return repoTry("StudentBaseRepository.findRegistrationConflicts", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ email: students.email, smer: students.smer, indexNumber: students.indexNumber, enrollmentYear: students.enrollmentYear })
        .from(students)
        .where(or(
          eq(students.email, email),
          and(eq(students.smer, smer), eq(students.indexNumber, indexNumber), eq(students.enrollmentYear, enrollmentYear)),
        ))
        .limit(2);
      return {
        emailTaken: rows.some((r) => r.email === email),
        indexTaken: rows.some((r) => r.smer === smer && r.indexNumber === indexNumber && r.enrollmentYear === enrollmentYear),
      };
    });
  }

  save(data: Partial<Student>): Promise<Result<Student>> {
    return repoTry("StudentBaseRepository.save", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, students, data as typeof students.$inferInsert);
      return rowToStudent(row);
    });
  }

  async findExistingIdentities(
    emails: string[],
    indexTriples: { smer: string; indexNumber: number; enrollmentYear: number }[],
  ): Promise<Result<{ emails: Set<string>; indexKeys: Set<string> }>> {
    try {
      const foundEmails = new Set<string>();
      const foundIndexKeys = new Set<string>();

      if (emails.length > 0) {
        const rows = await this.db
          .select({ email: students.email })
          .from(students)
          .where(inArray(sql`lower(${students.email})`, emails.map((e) => e.toLowerCase())));
        for (const row of rows) foundEmails.add(row.email.toLowerCase());
      }

      if (indexTriples.length > 0) {
        /*
         * Matched as an OR of triples rather than three separate IN lists: filtering on each
         * column independently would report a collision for a student who merely shares a smer
         * with one row and an index with another.
         */
        const conditions = indexTriples.map((t) =>
          and(
            eq(students.smer, t.smer),
            eq(students.indexNumber, t.indexNumber),
            eq(students.enrollmentYear, t.enrollmentYear),
          ),
        );
        const rows = await this.db
          .select({ smer: students.smer, indexNumber: students.indexNumber, enrollmentYear: students.enrollmentYear })
          .from(students)
          .where(or(...conditions));
        for (const row of rows) {
          foundIndexKeys.add(indexKey(row.smer, row.indexNumber, row.enrollmentYear));
        }
      }

      return Ok({ emails: foundEmails, indexKeys: foundIndexKeys });
    } catch (e) {
      getAppLogger().error("[StudentBaseRepository.findExistingIdentities]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async saveMany(rows: Partial<Student>[]): Promise<Result<Student[]>> {
    if (rows.length === 0) return Ok([]);
    try {
      const inserted = await this.db.transaction(async (tx) => {
        const result: Array<typeof students.$inferSelect> = [];
        for (const input of rows as (typeof students.$inferInsert)[]) {
          const ids = await tx.insert(students).values(input).$returningId();
          const [row] = await tx.select().from(students).where(eq(students.id, ids[0]!.id)).limit(1);
          if (!row) throw new Error("Inserted student could not be read back");
          result.push(row);
        }
        return result;
      });
      return Ok(inserted.map(rowToStudent));
    } catch (e) {
      getAppLogger().error("[StudentBaseRepository.saveMany]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  update(student: Student): Promise<Result<Student>> {
    return repoTry("StudentBaseRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      // The primary key selects the row and must not be in the SET (updateAndReturn refuses it);
      // `attendances` is a relation, not a column.
      const { id, attendances: _attendances, ...fields } = student;
      const [row] = await updateAndReturn(this.db, students, fields as Partial<typeof students.$inferInsert>, eq(students.id, id));
      return rowToStudent(row);
    });
  }

  count(): Promise<Result<number>> {
    return repoTry("StudentBaseRepository.count", MessageCode.INTERNAL_ERROR, async () => {
      const [{ total }] = await this.db.select({ total: count() }).from(students);
      return Number(total);
    });
  }

  countActiveByFaculty(facultyId: number): Promise<Result<number>> {
    return repoTry("StudentBaseRepository.countActiveByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const [{ total }] = await this.db.select({ total: count() }).from(students)
        .where(and(eq(students.facultyId, facultyId), eq(students.isActive, true), eq(students.isApproved, true)));
      return Number(total);
    });
  }

  async countActiveByFaculties(facultyIds: number[]): Promise<Result<Map<number, number>>> {
    if (facultyIds.length === 0) return Ok(new Map());
    try {
      const rows = await this.db
        .select({ facultyId: students.facultyId, total: count() })
        .from(students)
        .where(and(inArray(students.facultyId, facultyIds), eq(students.isActive, true), eq(students.isApproved, true)))
        .groupBy(students.facultyId);
      // Faculties with zero active students are absent from a GROUP BY result; callers read
      // through `?? 0` rather than relying on every requested id being present. `facultyId` is
      // nullable in the schema but the `inArray` filter above excludes NULL rows.
      return Ok(new Map(
        rows.flatMap((r) => (r.facultyId == null ? [] : [[r.facultyId, Number(r.total)] as const])),
      ));
    } catch (e) {
      getAppLogger().error("[StudentBaseRepository.countActiveByFaculties]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async countActiveByDepartmentsGroupedBySmer(departmentIds: number[]): Promise<Result<Map<number, Map<string, number>>>> {
    if (departmentIds.length === 0) return Ok(new Map());
    try {
      const rows = await this.db
        .select({
          departmentId: assistants.departmentId,
          smer: students.smer,
          activeStudentCount: countDistinct(studentSubjects.student_id),
        })
        .from(studentSubjects)
        .innerJoin(subjectAssistants, eq(subjectAssistants.subject_id, studentSubjects.subject_id))
        .innerJoin(assistants, eq(assistants.id, subjectAssistants.assistant_id))
        .innerJoin(students, eq(students.id, studentSubjects.student_id))
        .where(and(inArray(assistants.departmentId, departmentIds), eq(students.isActive, true), eq(students.isApproved, true)))
        .groupBy(assistants.departmentId, students.smer);

      const result = new Map<number, Map<string, number>>();
      for (const row of rows) {
        if (row.departmentId == null) continue;
        const smerKey = row.smer?.trim() || "—";
        const bySmer = result.get(row.departmentId) ?? new Map<string, number>();
        bySmer.set(smerKey, Number(row.activeStudentCount));
        result.set(row.departmentId, bySmer);
      }
      return Ok(result);
    } catch (e) {
      getAppLogger().error("[StudentBaseRepository.countActiveByDepartmentsGroupedBySmer]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  setActive(id: number, isActive: boolean): Promise<Result<void>> {
    return repoTry("StudentBaseRepository.setActive", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(students).set({ isActive }).where(eq(students.id, id));
      return;
    });
  }

  approvePending(ids: number[], facultyId: number, approver: StudentApprover): Promise<Result<StudentApprovalOutcome>> {
    return repoTry("StudentBaseRepository.approvePending", MessageCode.INTERNAL_ERROR, () => this.db.transaction(async (tx) => {
      // Lock the selected rows first so a concurrent approval or faculty move cannot slip between
      // the scope check and the update; the update repeats both predicates anyway.
      const rows = await tx.select({ id: students.id, facultyId: students.facultyId, isApproved: students.isApproved })
        .from(students).where(inArray(students.id, ids)).for("update");
      const inScope = new Map(rows.filter((row) => row.facultyId === facultyId).map((row) => [row.id, row.isApproved]));
      const outOfScope = ids.filter((id) => !inScope.has(id));
      if (outOfScope.length > 0) return { approved: [], alreadyApproved: [], outOfScope };
      const approved = ids.filter((id) => !inScope.get(id));
      if (approved.length > 0) {
        await tx.update(students)
          .set({ isApproved: true, approvedAt: new Date(), approvedById: approver.id, approvedByRole: approver.role })
          .where(and(inArray(students.id, approved), eq(students.facultyId, facultyId), eq(students.isApproved, false)));
      }
      return { approved, alreadyApproved: ids.filter((id) => inScope.get(id)), outOfScope: [] };
    }));
  }

  async deleteStudent(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(students).where(eq(students.id, id));
      return Ok(undefined);
    } catch (err: unknown) {
      if (isForeignKeyError(err))
        return ErrCode(MessageCode.STUDENT_STILL_REFERENCED);
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }

  updateFaculty(id: number, universityId: number | null, facultyId: number | null): Promise<Result<void>> {
    return repoTry("StudentBaseRepository.updateFaculty", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(students).set({ universityId, facultyId }).where(eq(students.id, id));
      return;
    });
  }

  findByFaculty(facultyId: number): Promise<Result<Student[]>> {
    return repoTry("StudentBaseRepository.findByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select(PUBLIC_COLS).from(students)
        .where(and(eq(students.facultyId, facultyId), eq(students.isActive, true)))
        .orderBy(asc(students.lastName), asc(students.firstName));
      return rows.map(rowToStudent);
    });
  }

  findPendingByFaculty(facultyId: number): Promise<Result<Student[]>> {
    return repoTry("StudentBaseRepository.findPendingByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select(PUBLIC_COLS).from(students)
        .where(and(eq(students.facultyId, facultyId), eq(students.isApproved, false)))
        .orderBy(asc(students.createdAt));
      return rows.map(rowToStudent);
    });
  }

  getDigestCadence(id: number): Promise<Result<DigestCadence | null>> {
    return repoTry("StudentBaseRepository.getDigestCadence", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ digestCadence: students.digestCadence })
        .from(students).where(eq(students.id, id)).limit(1);
      const row = rows[0];
      if (!row) return null;
      // Narrowed from the column's plain varchar; anything unexpected reads as 'off' so a stray
      // value results in no mail rather than a throw.
      return toDigestCadence(row.digestCadence);
    });
  }

  setDigestCadence(id: number, cadence: DigestCadence): Promise<Result<void>> {
    return repoTry("StudentBaseRepository.setDigestCadence", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(students).set({ digestCadence: cadence }).where(eq(students.id, id));
      return;
    });
  }
}

import { eq, and, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { subjects, assistants, subjectAssistants } from "../../db/schema";
import { Subject } from "../../../Domain/models/Subject";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import { SubjectAssistantDto } from "../../../Domain/dto/subject/SubjectAssistantDto";
import { repoTry } from "../repoTry";
import { invalidateAssistantAccess } from "../../cache/scanCache";

export class SubjectAssistantBaseRepository implements ISubjectAssistantBaseRepository {
  constructor(private readonly db: Db) {}

  isAssistantOfStudent(assistantId: number, studentId: number): Promise<Result<boolean>> {
    return repoTry("SubjectAssistantBaseRepository.isAssistantOfStudent", MessageCode.ACCESS_CHECK_FAILED, async () => {
      const [result] = await this.db.execute(sql`
        SELECT 1 FROM student_subjects ss
        WHERE ss.student_id = ${studentId}
          AND (
            EXISTS (SELECT 1 FROM subjects s WHERE s.id = ss.subject_id AND s.assistant_id = ${assistantId})
            OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = ss.subject_id AND sa.assistant_id = ${assistantId})
          )
        LIMIT 1
      `);
      return (result as unknown as unknown[]).length > 0;
    });
  }

  hasAccess(assistantId: number, subjectId: number): Promise<Result<boolean>> {
    return repoTry("SubjectAssistantBaseRepository.hasAccess", MessageCode.ACCESS_CHECK_FAILED, async () => {
      const [result] = await this.db.execute(sql`
        SELECT 1 FROM subjects WHERE id = ${subjectId} AND assistant_id = ${assistantId}
        UNION ALL
        SELECT 1 FROM subject_assistants WHERE subject_id = ${subjectId} AND assistant_id = ${assistantId}
        LIMIT 1
      `);
      return (result as unknown as unknown[]).length > 0;
    });
  }

  findBySubject(subjectId: number): Promise<Result<SubjectAssistantDto[]>> {
    return repoTry("SubjectAssistantBaseRepository.findBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const subjectRows = await this.db.select({ subject: subjects, owner: assistants })
        .from(subjects).innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(subjects.id, subjectId)).limit(1);
      if (!subjectRows[0]) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
      const { owner } = subjectRows[0];

      const coRows = await this.db.select({ sa: subjectAssistants, a: assistants })
        .from(subjectAssistants).innerJoin(assistants, eq(subjectAssistants.assistant_id, assistants.id))
        .where(eq(subjectAssistants.subject_id, subjectId));

      const result: SubjectAssistantDto[] = [
        { id: owner.id, firstName: owner.firstName, lastName: owner.lastName, email: owner.email, isOwner: true },
      ];
      for (const { a } of coRows) {
        if (a.id !== owner.id) {
          result.push({ id: a.id, firstName: a.firstName, lastName: a.lastName, email: a.email, isOwner: false });
        }
      }
      return result;
    });
  }

  findSubjectsByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    return repoTry("SubjectAssistantBaseRepository.findSubjectsByAssistant", MessageCode.INTERNAL_ERROR, async () => {
      const [owned, coRows] = await Promise.all([
        this.db.select().from(subjects)
          .where(and(eq(subjects.assistant_id, assistantId), eq(subjects.isActive, true))),
        this.db.select({ subject: subjects }).from(subjectAssistants)
          .innerJoin(subjects, eq(subjectAssistants.subject_id, subjects.id))
          .where(and(eq(subjectAssistants.assistant_id, assistantId), eq(subjects.isActive, true))),
      ]);

      const seen = new Set(owned.map(s => s.id));
      const all = [...owned.map(r => Object.assign(new Subject(), r))];
      for (const { subject } of coRows) {
        if (!seen.has(subject.id)) { seen.add(subject.id); all.push(Object.assign(new Subject(), subject)); }
      }
      return all.sort((a, b) => a.name.localeCompare(b.name));
    });
  }

  assign(subjectId: number, assistantId: number): Promise<Result<void>> {
    return repoTry("SubjectAssistantBaseRepository.assign", MessageCode.INTERNAL_ERROR, async () => {
      const [subjectRows, assistantRows, existing] = await Promise.all([
        this.db.select({ assistantId: subjects.assistant_id }).from(subjects).where(eq(subjects.id, subjectId)).limit(1),
        this.db.select({ id: assistants.id }).from(assistants).where(eq(assistants.id, assistantId)).limit(1),
        this.db.select({ id: subjectAssistants.id }).from(subjectAssistants)
          .where(and(eq(subjectAssistants.subject_id, subjectId), eq(subjectAssistants.assistant_id, assistantId))).limit(1),
      ]);
      if (!subjectRows[0]) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
      if (subjectRows[0].assistantId === assistantId) return ErrCode(MessageCode.ASSISTANT_ALREADY_OWNER);
      if (!assistantRows[0]) return ErrCode(MessageCode.ASSISTANT_NOT_FOUND);
      if (existing.length > 0) return ErrCode(MessageCode.ASSISTANT_ALREADY_ASSIGNED);
      await this.db.insert(subjectAssistants).values({ subject_id: subjectId, assistant_id: assistantId });
      return;
    });
  }

  unassign(subjectId: number, assistantId: number): Promise<Result<void>> {
    return repoTry("SubjectAssistantBaseRepository.unassign", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(subjectAssistants).where(and(eq(subjectAssistants.subject_id, subjectId), eq(subjectAssistants.assistant_id, assistantId)));
      // The cached access grant (attendance scans, projector polling) must not outlive the removal.
      await invalidateAssistantAccess(assistantId, subjectId);
      return;
    });
  }
}

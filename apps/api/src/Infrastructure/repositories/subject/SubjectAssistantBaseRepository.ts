import { eq, and, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { subjects, assistants, subjectAssistants } from "../../db/schema";
import { Subject } from "../../../Domain/models/Subject";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";
import { SubjectAssistantDto } from "../../../Domain/dto/subject/SubjectAssistantDto";

export class SubjectAssistantBaseRepository implements ISubjectAssistantBaseRepository {
  constructor(private readonly db: Db) {}

  async isAssistantOfStudent(assistantId: number, studentId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db.execute(sql`
        SELECT 1 FROM student_subjects ss
        WHERE ss.student_id = ${studentId}
          AND (
            EXISTS (SELECT 1 FROM subjects s WHERE s.id = ss.subject_id AND s.assistant_id = ${assistantId})
            OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = ss.subject_id AND sa.assistant_id = ${assistantId})
          )
        LIMIT 1
      `);
      return Ok(result.rows.length > 0);
    } catch {
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async hasAccess(assistantId: number, subjectId: number): Promise<Result<boolean>> {
    try {
      const owned = await this.db.select({ id: subjects.id }).from(subjects)
        .where(and(eq(subjects.id, subjectId), eq(subjects.assistant_id, assistantId))).limit(1);
      if (owned.length > 0) return Ok(true);
      const assigned = await this.db.select({ id: subjectAssistants.id }).from(subjectAssistants)
        .where(and(eq(subjectAssistants.subject_id, subjectId), eq(subjectAssistants.assistant_id, assistantId))).limit(1);
      return Ok(assigned.length > 0);
    } catch {
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySubject(subjectId: number): Promise<Result<SubjectAssistantDto[]>> {
    try {
      const subjectRows = await this.db.select({ subject: subjects, owner: assistants })
        .from(subjects).innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(subjects.id, subjectId)).limit(1);
      if (!subjectRows[0]) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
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
      return Ok(result);
    } catch {
      return Err("Greška pri učitavanju asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubjectsByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    try {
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
      return Ok(all.sort((a, b) => a.name.localeCompare(b.name)));
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async assign(subjectId: number, assistantId: number): Promise<Result<void>> {
    try {
      const subjectRows = await this.db.select({ assistantId: subjects.assistant_id }).from(subjects).where(eq(subjects.id, subjectId)).limit(1);
      if (!subjectRows[0]) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      if (subjectRows[0].assistantId === assistantId) return Err("Asistent je već vlasnik predmeta", StatusByCode[ErrorCode.CONFLICT]);
      const assistantRows = await this.db.select({ id: assistants.id }).from(assistants).where(eq(assistants.id, assistantId)).limit(1);
      if (!assistantRows[0]) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const existing = await this.db.select({ id: subjectAssistants.id }).from(subjectAssistants)
        .where(and(eq(subjectAssistants.subject_id, subjectId), eq(subjectAssistants.assistant_id, assistantId))).limit(1);
      if (existing.length > 0) return Err("Asistent je već dodeljen ovom predmetu", StatusByCode[ErrorCode.CONFLICT]);
      await this.db.insert(subjectAssistants).values({ subject_id: subjectId, assistant_id: assistantId });
      return Ok(undefined);
    } catch {
      return Err("Greška pri dodavanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async unassign(subjectId: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.db.delete(subjectAssistants).where(and(eq(subjectAssistants.subject_id, subjectId), eq(subjectAssistants.assistant_id, assistantId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri uklanjanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

import { AppDataSource } from "../../config/database";
import { SubjectAssistant } from "../../entities/SubjectAssistant";
import { Subject } from "../../entities/Subject";
import { Assistant } from "../../entities/Assistant";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class SubjectAssistantRepository {
  private get repo() {
    return AppDataSource.getRepository(SubjectAssistant);
  }

  /** Check if assistant has access to subject (owner OR co-assigned) */
  async hasAccess(assistantId: number, subjectId: number): Promise<Result<boolean>> {
    try {
      // Owner check via subjects.assistant_id
      const ownerCount = await AppDataSource.getRepository(Subject).count({
        where: { id: subjectId, assistant: { id: assistantId } },
      });
      if (ownerCount > 0) return Ok(true);

      // Co-assistant check via subject_assistants
      const assignedCount = await this.repo.count({
        where: { subject: { id: subjectId }, assistant: { id: assistantId } },
      });
      return Ok(assignedCount > 0);
    } catch {
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /** Get all assistants assigned to a subject (owner + co-assistants) */
  async findBySubject(subjectId: number): Promise<Result<{ id: number; firstName: string; lastName: string; email: string; isOwner: boolean }[]>> {
    try {
      const subject = await AppDataSource.getRepository(Subject).findOne({
        where: { id: subjectId },
        relations: ["assistant"],
      });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      const coRows = await this.repo.find({
        where: { subject: { id: subjectId } },
        relations: ["assistant"],
      });

      const coIds = new Set(coRows.map((r) => r.assistant.id));
      const result: { id: number; firstName: string; lastName: string; email: string; isOwner: boolean }[] = [
        {
          id: subject.assistant.id,
          firstName: subject.assistant.firstName,
          lastName: subject.assistant.lastName,
          email: subject.assistant.email,
          isOwner: true,
        },
      ];

      for (const row of coRows) {
        if (row.assistant.id !== subject.assistant.id) {
          result.push({
            id: row.assistant.id,
            firstName: row.assistant.firstName,
            lastName: row.assistant.lastName,
            email: row.assistant.email,
            isOwner: false,
          });
        }
      }

      return Ok(result);
    } catch {
      return Err("Greška pri učitavanju asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /** Get all subjects accessible by an assistant (owned + co-assigned) */
  async findSubjectsByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    try {
      const owned = await AppDataSource.getRepository(Subject).find({
        where: { assistant: { id: assistantId }, isActive: true },
        order: { name: "ASC" },
      });

      const coRows = await this.repo.find({
        where: { assistant: { id: assistantId } },
        relations: ["subject"],
      });

      const coSubjects = coRows
        .map((r) => r.subject)
        .filter((s) => s.isActive && !owned.find((o) => o.id === s.id));

      const all = [...owned, ...coSubjects].sort((a, b) => a.name.localeCompare(b.name));
      return Ok(all);
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /** Add co-assistant to subject */
  async assign(subjectId: number, assistantId: number): Promise<Result<void>> {
    try {
      const subject = await AppDataSource.getRepository(Subject).findOneBy({ id: subjectId });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      const assistant = await AppDataSource.getRepository(Assistant).findOneBy({ id: assistantId });
      if (!assistant) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      // Don't add owner as co-assistant
      if (subject.assistant?.id === assistantId) {
        return Err("Asistent je već vlasnik predmeta", StatusByCode[ErrorCode.CONFLICT]);
      }

      const exists = await this.repo.count({
        where: { subject: { id: subjectId }, assistant: { id: assistantId } },
      });
      if (exists > 0) return Err("Asistent je već dodeljen ovom predmetu", StatusByCode[ErrorCode.CONFLICT]);

      const entity = this.repo.create({ subject, assistant });
      await this.repo.save(entity);
      return Ok(undefined);
    } catch {
      return Err("Greška pri dodavanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /** Remove co-assistant from subject */
  async unassign(subjectId: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.repo.delete({
        subject: { id: subjectId },
        assistant: { id: assistantId },
      });
      return Ok(undefined);
    } catch {
      return Err("Greška pri uklanjanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

import { DataSource, Repository } from "typeorm";
import { SubjectAssistant } from "../../../Domain/models/SubjectAssistant";
import { Subject } from "../../../Domain/models/Subject";
import { Assistant } from "../../../Domain/models/Assistant";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";
import { SubjectAssistantDto } from "../../../Domain/dto/subject/SubjectAssistantDto";

export class SubjectAssistantBaseRepository implements ISubjectAssistantBaseRepository {
  private readonly repo: Repository<SubjectAssistant>;
  private readonly subjectRepo: Repository<Subject>;
  private readonly assistantRepo: Repository<Assistant>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(SubjectAssistant);
    this.subjectRepo = dataSource.getRepository(Subject);
    this.assistantRepo = dataSource.getRepository(Assistant);
  }

  async hasAccess(assistantId: number, subjectId: number): Promise<Result<boolean>> {
    try {
      const ownerCount = await this.subjectRepo.count({ where: { id: subjectId, assistant: { id: assistantId } } });
      if (ownerCount > 0) return Ok(true);
      const assignedCount = await this.repo.count({ where: { subject: { id: subjectId }, assistant: { id: assistantId } } });
      return Ok(assignedCount > 0);
    } catch {
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySubject(subjectId: number): Promise<Result<SubjectAssistantDto[]>> {
    try {
      const subject = await this.subjectRepo.findOne({ where: { id: subjectId }, relations: ["assistant"] });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      const coRows = await this.repo.find({ where: { subject: { id: subjectId } }, relations: ["assistant"] });
      const result: SubjectAssistantDto[] = [
        { id: subject.assistant.id, firstName: subject.assistant.firstName, lastName: subject.assistant.lastName, email: subject.assistant.email, isOwner: true },
      ];
      for (const row of coRows) {
        if (row.assistant.id !== subject.assistant.id) {
          result.push({ id: row.assistant.id, firstName: row.assistant.firstName, lastName: row.assistant.lastName, email: row.assistant.email, isOwner: false });
        }
      }
      return Ok(result);
    } catch {
      return Err("Greška pri učitavanju asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubjectsByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    try {
      const owned = await this.subjectRepo.find({ where: { assistant: { id: assistantId }, isActive: true }, order: { name: "ASC" } });
      const coRows = await this.repo.find({ where: { assistant: { id: assistantId } }, relations: ["subject"] });
      const coSubjects = coRows.map((r) => r.subject).filter((s) => s.isActive && !owned.find((o) => o.id === s.id));
      return Ok([...owned, ...coSubjects].sort((a, b) => a.name.localeCompare(b.name)));
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async assign(subjectId: number, assistantId: number): Promise<Result<void>> {
    try {
      const subject = await this.subjectRepo.findOneBy({ id: subjectId });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const assistant = await this.assistantRepo.findOneBy({ id: assistantId });
      if (!assistant) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      if (subject.assistant?.id === assistantId) return Err("Asistent je već vlasnik predmeta", StatusByCode[ErrorCode.CONFLICT]);
      const exists = await this.repo.count({ where: { subject: { id: subjectId }, assistant: { id: assistantId } } });
      if (exists > 0) return Err("Asistent je već dodeljen ovom predmetu", StatusByCode[ErrorCode.CONFLICT]);
      await this.repo.save(this.repo.create({ subject, assistant }));
      return Ok(undefined);
    } catch {
      return Err("Greška pri dodavanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async unassign(subjectId: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.repo.delete({ subject: { id: subjectId }, assistant: { id: assistantId } });
      return Ok(undefined);
    } catch {
      return Err("Greška pri uklanjanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

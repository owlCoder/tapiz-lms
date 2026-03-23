import type { ISubjectService } from "../Domain/services/ISubjectService";
import type { CreateSubjectDto } from "../Domain/dto/CreateSubjectDto";
import type { ISubjectRepository } from "../Domain/repositories/ISubjectRepository";
import type { IAssistantRepository } from "../Domain/repositories/IAssistantRepository";
import type { Subject } from "../entities/Subject";
import type { StudentSubject } from "../entities/StudentSubject";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import { Result, Err, Ok } from "../core/Result";
import { SubjectAssistantRepository } from "../Database/repositories/SubjectAssistantRepository";

export class SubjectService implements ISubjectService {
  private readonly subjectAssistantRepo = new SubjectAssistantRepository();

  constructor(
    private readonly subjectRepo: ISubjectRepository,
    private readonly assistantRepo: IAssistantRepository,
  ) {}

  async getAll(): Promise<Result<Subject[]>> {
    return this.subjectRepo.findAll();
  }

  async getByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    return this.subjectRepo.findAllByAssistant(assistantId);
  }

  async getById(id: number): Promise<Result<Subject>> {
    const result = await this.subjectRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async create(assistantId: number, dto: CreateSubjectDto): Promise<Result<Subject>> {
    if (!dto.name?.trim() || !dto.code?.trim()) {
      return Err("Naziv i šifra predmeta su obavezni", StatusByCode[ErrorCode.VALIDATION]);
    }
    const existingResult = await this.subjectRepo.findByCode(dto.code.trim().toUpperCase());
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) return Err("Predmet sa tom šifrom već postoji", StatusByCode[ErrorCode.CONFLICT]);

    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;

    return this.subjectRepo.save({
      name: dto.name.trim(),
      code: dto.code.trim().toUpperCase(),
      absenceThreshold: dto.absenceThreshold ?? 30,
      assistant: assistantResult.value,
    });
  }

  // update and deactivate remain owner-only (intentional — only owner can edit/delete a subject)
  async update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (subject.assistant.id !== assistantId) {
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    if (dto.name) subject.name = dto.name.trim();
    if (dto.code) subject.code = dto.code.trim().toUpperCase();
    if (dto.absenceThreshold !== undefined) subject.absenceThreshold = dto.absenceThreshold;
    return this.subjectRepo.update(subject);
  }

  async deactivate(assistantId: number, subjectId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (subject.assistant.id !== assistantId) {
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    subject.isActive = false;
    const updateResult = await this.subjectRepo.update(subject);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async getStudentSubjects(studentId: number): Promise<Result<Subject[]>> {
    return this.subjectRepo.findStudentSubjects(studentId);
  }

  async getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> {
    return this.subjectRepo.findSubjectStudents(subjectId);
  }

  async enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    // Allow owner OR co-assistant
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) {
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const enrollResult = await this.subjectRepo.enrollStudent(studentId, subjectId);
    if (!enrollResult.ok) return enrollResult;
    return Ok(undefined);
  }

  async unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    // Allow owner OR co-assistant
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) {
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    return this.subjectRepo.unenrollStudent(studentId, subjectId);
  }
}

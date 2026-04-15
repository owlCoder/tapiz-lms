import type { ISubjectService } from "../../Domain/services/ISubjectService";
import type { CreateSubjectDto } from "../../Domain/dto/subject/CreateSubjectDto";
import type { ISubjectRepository } from "../../Domain/repositories/ISubjectRepository";
import type { IAssistantRepository } from "../../Domain/repositories/assistant/IAssistantRepository";
import type { ISubjectAssistantBaseRepository } from "../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Subject } from "../../Domain/models/Subject";
import type { StudentSubject } from "../../Domain/models/StudentSubject";
import type { SubjectAssistantDto } from "../../Domain/dto/subject/SubjectAssistantDto";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Err, Ok } from "../../core/Result";

export class SubjectService implements ISubjectService {
  constructor(
    private readonly subjectRepo: ISubjectRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async getAll(): Promise<Result<Subject[]>> { return this.subjectRepo.findAll(); }
  async getByAssistant(assistantId: number): Promise<Result<Subject[]>> { return this.subjectRepo.findAllByAssistant(assistantId); }

  async getById(id: number): Promise<Result<Subject>> {
    const result = await this.subjectRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async getMySubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.subjectAssistantRepo.findSubjectsByAssistant(assistantId);
  }

  async create(assistantId: number, dto: CreateSubjectDto): Promise<Result<Subject>> {
    if (!dto.name?.trim() || !dto.code?.trim())
      return Err("Naziv i šifra predmeta su obavezni", StatusByCode[ErrorCode.VALIDATION]);
    const existingResult = await this.subjectRepo.findByCode(dto.code.trim().toUpperCase());
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) return Err("Predmet sa tom šifrom već postoji", StatusByCode[ErrorCode.CONFLICT]);
    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;
    const saveResult = await this.subjectRepo.save({
      name: dto.name.trim(),
      code: dto.code.trim().toUpperCase(),
      absenceThreshold: dto.absenceThreshold ?? 30,
      assistant: assistantResult.value,
    });
    if (!saveResult.ok) return saveResult;
    // Auto-assign creator as assistant on the subject
    await this.subjectAssistantRepo.assign(saveResult.value.id, assistantId).catch(() => {});
    return saveResult;
  }

  async update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    if (dto.name) subject.name = dto.name.trim();
    if (dto.code) subject.code = dto.code.trim().toUpperCase();
    if (dto.absenceThreshold !== undefined) subject.absenceThreshold = dto.absenceThreshold;
    return this.subjectRepo.update(subject);
  }

  async getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.subjectRepo.findInactiveByAssistant(assistantId);
  }

  async activate(assistantId: number, subjectId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    // Check access: owner or assigned via subject_assistant
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value)
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    if (subject.isActive) {
      return Err("Predmet je već aktivan", StatusByCode[ErrorCode.CONFLICT]);
    }

    subject.isActive = true;
    const updateResult = await this.subjectRepo.update(subject);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async deactivate(assistantId: number, subjectId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (subject.assistant.id !== assistantId) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    subject.isActive = false;
    const updateResult = await this.subjectRepo.update(subject);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async getStudentSubjects(studentId: number): Promise<Result<Subject[]>> { return this.subjectRepo.findStudentSubjects(studentId); }
  async getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> { return this.subjectRepo.findSubjectStudents(subjectId); }

  async getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>> {
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.subjectAssistantRepo.findBySubject(subjectId);
  }

  async addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok || !subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (subjectResult.value.assistant.id !== ownerId) return Err("Samo vlasnik predmeta može dodavati asistente", StatusByCode[ErrorCode.FORBIDDEN]);
    const result = await this.subjectAssistantRepo.assign(subjectId, assistantId);
    if (!result.ok) return result;
    return Ok(undefined);
  }

  async removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok || !subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (subjectResult.value.assistant.id !== ownerId) return Err("Samo vlasnik predmeta može uklanjati asistente", StatusByCode[ErrorCode.FORBIDDEN]);
    if (targetAssistantId === ownerId) return Err("Ne možete ukloniti sebe kao vlasnika", StatusByCode[ErrorCode.VALIDATION]);
    return this.subjectAssistantRepo.unassign(subjectId, targetAssistantId);
  }

  async enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    const enrollResult = await this.subjectRepo.enrollStudent(studentId, subjectId);
    if (!enrollResult.ok) return enrollResult;
    return Ok(undefined);
  }

  async unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.subjectRepo.unenrollStudent(studentId, subjectId);
  }
}

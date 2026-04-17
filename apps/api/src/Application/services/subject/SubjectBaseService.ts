import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { CreateSubjectDto } from "../../../Domain/dto/subject/CreateSubjectDto";
import { Subject } from "../../../Domain/models/Subject";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Err, Ok } from "../../../core/Result";
import { ISubjectBaseService } from "../../../Domain/services/subject/ISubjectBaseService";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { getOrSet, invalidatePattern } from "../../../Infrastructure/cache/cacheHelper";

const SUBJECT_TTL = 60; // seconds

export class SubjectBaseService implements ISubjectBaseService {
  constructor(
    private readonly subjectRepo: ISubjectBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async getAll(): Promise<Result<Subject[]>> {
    const data = await getOrSet("subjects:all", SUBJECT_TTL, () =>
      this.subjectRepo.findAll().then(r => { if (!r.ok) throw new Error(r.error); return r.value; })
    ).catch(() => null);
    if (data) return Ok(data);
    return this.subjectRepo.findAll();
  }

  async getById(id: number): Promise<Result<Subject>> {
    const result = await this.subjectRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async getByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    const data = await getOrSet(`subjects:assistant:${assistantId}`, SUBJECT_TTL, () =>
      this.subjectRepo.findAllByAssistant(assistantId).then(r => { if (!r.ok) throw new Error(r.error); return r.value; })
    ).catch(() => null);
    if (data) return Ok(data);
    return this.subjectRepo.findAllByAssistant(assistantId);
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
    await this.subjectAssistantRepo.assign(saveResult.value.id, assistantId).catch(() => {});
    await invalidatePattern("subjects:*");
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
    const updateResult = await this.subjectRepo.update(subject);
    if (updateResult.ok) await invalidatePattern("subjects:*");
    return updateResult;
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
    await invalidatePattern("subjects:*");
    return Ok(undefined);
  }

  async activate(assistantId: number, subjectId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    if (subject.isActive) return Err("Predmet je već aktivan", StatusByCode[ErrorCode.CONFLICT]);

    subject.isActive = true;
    const updateResult = await this.subjectRepo.update(subject);
    if (!updateResult.ok) return updateResult;
    await invalidatePattern("subjects:*");
    return Ok(undefined);
  }

  async getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.subjectRepo.findInactiveByAssistant(assistantId);
  }
}
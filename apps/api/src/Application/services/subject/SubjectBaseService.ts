import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { CreateSubjectDto } from "../../../Domain/dto/subject/CreateSubjectDto";
import { Subject } from "../../../Domain/models/Subject";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Err, Ok } from "../../../shared/result";
import { ISubjectBaseService } from "../../../Domain/services/subject/ISubjectBaseService";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { getOrSet, invalidatePattern } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";
import { getCurrentAcademicYear } from "../../../Domain/utils/academicYear";
import type { PlanType } from "../../../Domain/types";
import type { IPlanDefinitionService } from "../../../Domain/services/plan/IPlanDefinitionService";

const SUBJECT_TTL = 60;

function isValidAcademicYear(value: string): boolean {
  const match = value.match(/^(\d{4})\/(\d{4})$/);
  if (!match) return false;
  return parseInt(match[2]) === parseInt(match[1]) + 1;
}

export class SubjectBaseService implements ISubjectBaseService {
  constructor(
    private readonly subjectRepo: ISubjectBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly planDefinitionService: IPlanDefinitionService,
  ) {}

  private async resolveMaxSubjects(plan: PlanType): Promise<number> {
    const result = await this.planDefinitionService.getPlanByName(plan);
    if (result.ok && result.value) {
      return result.value.maxSubjects ?? Number.POSITIVE_INFINITY;
    }
    return Number.POSITIVE_INFINITY;
  }

  async getAll(): Promise<Result<Subject[]>> {
    const data = await getOrSet(cacheKey("subjects", "all"), SUBJECT_TTL, () =>
      this.subjectRepo.findAll().then((r) => { if (!r.ok) throw new Error(r.error); return r.value; })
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
    const data = await getOrSet(cacheKey("subjects", "assistant", assistantId), SUBJECT_TTL, () =>
      this.subjectRepo.findAllByAssistant(assistantId).then((r) => { if (!r.ok) throw new Error(r.error); return r.value; })
    ).catch(() => null);
    if (data) return Ok(data);
    return this.subjectRepo.findAllByAssistant(assistantId);
  }

  async create(assistantId: number, dto: CreateSubjectDto, plan: PlanType = "starter"): Promise<Result<Subject>> {
    if (!dto.name?.trim() || !dto.code?.trim())
      return Err("Naziv i šifra predmeta su obavezni", StatusByCode[ErrorCode.VALIDATION]);

    const academicYear = dto.academicYear?.trim() || getCurrentAcademicYear();
    if (!isValidAcademicYear(academicYear))
      return Err("Akademska godina mora biti u formatu 20YY/20YY (npr. 2024/2025)", StatusByCode[ErrorCode.VALIDATION]);

    const name = dto.name.trim();
    const code = dto.code.trim().toUpperCase();

    const [existingResult, assistantResult, allResult] = await Promise.all([
      this.subjectRepo.findByNameCodeYear(name, code, academicYear),
      this.assistantRepo.findById(assistantId),
      this.subjectRepo.findAllByAssistant(assistantId),
    ]);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value)
      return Err("Predmet sa istim nazivom, šifrom i akademskom godinom već postoji", StatusByCode[ErrorCode.CONFLICT]);
    if (!assistantResult.ok) return assistantResult;

    const allSubjects = allResult.ok ? allResult.value : [];
    const activeCount = allSubjects.filter((s) => s.isActive).length;
    const maxSubjects = await this.resolveMaxSubjects(plan);
    if (Number.isFinite(maxSubjects) && activeCount >= maxSubjects)
      return Err(`Dostigli ste maksimalan broj aktivnih predmeta (${maxSubjects}) za vaš plan. Nadogradite plan za više predmeta.`, StatusByCode[ErrorCode.FORBIDDEN]);

    const nextOrder = allSubjects.length;

    const smer = dto.smer?.trim().toUpperCase() || "PR";

    const saveResult = await this.subjectRepo.save({
      name,
      code,
      academicYear,
      absenceThreshold: dto.absenceThreshold ?? 30,
      sessionTypeLimits: dto.sessionTypeLimits ?? {},
      sortOrder: nextOrder,
      smer,
      assistant: assistantResult.value,
    });
    if (!saveResult.ok) return saveResult;
    await this.subjectAssistantRepo.assign(saveResult.value.id, assistantId).catch(() => {});
    await invalidatePattern(cacheKey("subjects") + ":*");
    return saveResult;
  }

  async update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value)
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const newName = dto.name?.trim() ?? subject.name;
    const newCode = dto.code?.trim().toUpperCase() ?? subject.code;
    const newYear = dto.academicYear?.trim() ?? subject.academicYear;

    if (dto.academicYear && !isValidAcademicYear(newYear))
      return Err("Akademska godina mora biti u formatu 20YY/20YY", StatusByCode[ErrorCode.VALIDATION]);

    const keyChanged = newName !== subject.name || newCode !== subject.code || newYear !== subject.academicYear;
    if (keyChanged) {
      const existingResult = await this.subjectRepo.findByNameCodeYear(newName, newCode, newYear);
      if (!existingResult.ok) return existingResult;
      if (existingResult.value && existingResult.value.id !== subjectId)
        return Err("Predmet sa istim nazivom, šifrom i akademskom godinom već postoji", StatusByCode[ErrorCode.CONFLICT]);
    }

    subject.name = newName;
    subject.code = newCode;
    subject.academicYear = newYear;
    if (dto.absenceThreshold !== undefined) subject.absenceThreshold = dto.absenceThreshold;
    if (dto.sessionTypeLimits !== undefined) subject.sessionTypeLimits = dto.sessionTypeLimits;
    if (dto.allowSelfEnrollment !== undefined) subject.allowSelfEnrollment = dto.allowSelfEnrollment;
    const updateResult = await this.subjectRepo.update(subject);
    if (updateResult.ok) await invalidatePattern(cacheKey("subjects") + ":*");
    return updateResult;
  }

  async reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>> {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0)
      return Err("Lista predmeta je prazna", StatusByCode[ErrorCode.VALIDATION]);

    const allResult = await this.subjectRepo.findAllByAssistant(assistantId);
    if (!allResult.ok) return allResult;
    const ownedIds = new Set(allResult.value.map((s) => s.id));
    if (!orderedIds.every((id) => ownedIds.has(id)))
      return Err("Jedan ili više predmeta ne pripada vašem nalogu", StatusByCode[ErrorCode.FORBIDDEN]);

    const result = await this.subjectRepo.reorder(assistantId, orderedIds);
    if (result.ok) await invalidatePattern(cacheKey("subjects") + ":*");
    return result;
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
    await invalidatePattern(cacheKey("subjects") + ":*");
    return Ok(undefined);
  }

  async activate(assistantId: number, subjectId: number, plan: PlanType = "starter"): Promise<Result<void>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (subject.isActive) return Err("Predmet je već aktivan", StatusByCode[ErrorCode.CONFLICT]);
    const allResult = await this.subjectRepo.findAllByAssistant(assistantId);
    const activeCount = allResult.ok ? allResult.value.filter((s) => s.isActive).length : 0;
    const maxSubjects = await this.resolveMaxSubjects(plan);
    if (Number.isFinite(maxSubjects) && activeCount >= maxSubjects)
      return Err(`Dostigli ste maksimalan broj aktivnih predmeta (${maxSubjects}) za vaš plan. Nadogradite plan za više predmeta.`, StatusByCode[ErrorCode.FORBIDDEN]);
    subject.isActive = true;
    const updateResult = await this.subjectRepo.update(subject);
    if (!updateResult.ok) return updateResult;
    await invalidatePattern(cacheKey("subjects") + ":*");
    return Ok(undefined);
  }

  async getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.subjectRepo.findInactiveByAssistant(assistantId);
  }
}

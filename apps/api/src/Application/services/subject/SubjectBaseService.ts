import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { CreateSubjectDto } from "../../../Domain/dto/subject/CreateSubjectDto";
import { Subject } from "../../../Domain/models/Subject";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, resultErrorMessage, ErrCode } from "../../../shared/result";
import { ISubjectBaseService } from "../../../Domain/services/subject/ISubjectBaseService";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { getOrSet, invalidateMany, invalidatePattern } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";
import { getCurrentAcademicYear } from "../../../Domain/utils/academicYear";
import type { PlanType } from "../../../Domain/types";
import type { IPlanDefinitionService } from "../../../Domain/services/plan/IPlanDefinitionService";
import { QR_ROTATE_INTERVAL_MAX_SEC, QR_ROTATE_INTERVAL_MIN_SEC } from "../../../shared/config";

const SUBJECT_TTL = 60;

/**
 * Defence in depth for the per-subject rotating-QR cadence.
 *
 * Zod already rejects out-of-range values at the edge, but the bounds also matter for rows
 * written before this column existed and for any future non-HTTP caller (import, seed, admin
 * tooling), so the service re-clamps rather than trusting its input. `null`/`undefined` are
 * preserved as "no override" — the subject then inherits `QR_ROTATE_INTERVAL_SEC`.
 */
function clampQrRotateInterval(value: number | null | undefined): number | null {
  if (value == null) return null;
  if (!Number.isFinite(value)) return null;
  return Math.min(QR_ROTATE_INTERVAL_MAX_SEC, Math.max(QR_ROTATE_INTERVAL_MIN_SEC, Math.round(value)));
}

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

  private async invalidateLists(subjectIds: number[], actorId: number): Promise<void> {
    try {
      const related = await this.subjectRepo.findRelatedUserIds(subjectIds);
      if (!related.ok) throw new Error(resultErrorMessage(related.error));
      await invalidateMany([
        cacheKey("subjects", "all"),
        ...[...new Set([actorId, ...related.value.assistantIds])].map(id => cacheKey("subjects", "assistant", id)),
        ...related.value.studentIds.map(id => cacheKey("subjects", "student", id)),
      ]);
    } catch {
      // Unknown membership must not leave a former reader's list stale.
      await invalidatePattern(cacheKey("subjects") + ":*");
    }
  }

  private async resolveMaxSubjects(plan: PlanType): Promise<number> {
    const result = await this.planDefinitionService.getPlanByName(plan);
    if (result.ok && result.value) {
      return result.value.maxSubjects ?? Number.POSITIVE_INFINITY;
    }
    return Number.POSITIVE_INFINITY;
  }

  async getAll(): Promise<Result<Subject[]>> {
    const data = await getOrSet(cacheKey("subjects", "all"), SUBJECT_TTL, () =>
      this.subjectRepo.findAll().then((r) => { if (!r.ok) throw new Error(resultErrorMessage(r.error)); return r.value; }),
      { coalesce: true },
    ).catch(() => null);
    if (data) return Ok(data);
    return this.subjectRepo.findAll();
  }

  async getById(id: number): Promise<Result<Subject>> {
    const result = await this.subjectRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    return Ok(result.value);
  }

  async getByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    const data = await getOrSet(cacheKey("subjects", "assistant", assistantId), SUBJECT_TTL, () =>
      this.subjectRepo.findAllByAssistant(assistantId).then((r) => { if (!r.ok) throw new Error(resultErrorMessage(r.error)); return r.value; }),
      { coalesce: true },
    ).catch(() => null);
    if (data) return Ok(data);
    return this.subjectRepo.findAllByAssistant(assistantId);
  }

  async create(assistantId: number, dto: CreateSubjectDto, plan: PlanType = "starter"): Promise<Result<Subject>> {
    if (!dto.name?.trim() || !dto.code?.trim())
      return ErrCode(MessageCode.SUBJECT_NAME_AND_CODE_REQUIRED);

    const academicYear = dto.academicYear?.trim() || getCurrentAcademicYear();
    if (!isValidAcademicYear(academicYear))
      return ErrCode(MessageCode.INVALID_ACADEMIC_YEAR_FORMAT);

    const name = dto.name.trim();
    const code = dto.code.trim().toUpperCase();
    // Resolved before the duplicate check, because smer is part of subject identity.
    const smer = dto.smer?.trim().toUpperCase() || "PR";

    const [existingResult, assistantResult, allResult] = await Promise.all([
      this.subjectRepo.findByCodeYearSmer(code, academicYear, smer),
      this.assistantRepo.findById(assistantId),
      this.subjectRepo.findAllByAssistant(assistantId),
    ]);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value)
      return ErrCode(MessageCode.SUBJECT_ALREADY_EXISTS);
    if (!assistantResult.ok) return assistantResult;

    const allSubjects = allResult.ok ? allResult.value : [];
    const activeCount = allSubjects.filter((s) => s.isActive).length;
    const maxSubjects = await this.resolveMaxSubjects(plan);
    if (Number.isFinite(maxSubjects) && activeCount >= maxSubjects)
      return ErrCode(MessageCode.PLAN_SUBJECTS_LIMIT_REACHED, { count: maxSubjects });

    const nextOrder = allSubjects.length;

    const saveResult = await this.subjectRepo.save({
      name,
      code,
      academicYear,
      absenceThreshold: dto.absenceThreshold ?? 30,
      sessionTypeLimits: dto.sessionTypeLimits ?? {},
      weeklyHours: dto.weeklyHours ?? {},
      minAttendancePct: dto.minAttendancePct ?? null,
      qrRotateIntervalSec: clampQrRotateInterval(dto.qrRotateIntervalSec),
      sortOrder: nextOrder,
      smer,
      studyProgramId: dto.studyProgramId ?? null,
      assistant: assistantResult.value,
    });
    if (!saveResult.ok) return saveResult;
    await this.subjectAssistantRepo.assign(saveResult.value.id, assistantId).catch(() => {});
    await invalidateMany([cacheKey("subjects", "all"), cacheKey("subjects", "assistant", assistantId)]);
    return saveResult;
  }

  async update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value)
      return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    const newName = dto.name?.trim() ?? subject.name;
    const newCode = dto.code?.trim().toUpperCase() ?? subject.code;
    const newYear = dto.academicYear?.trim() ?? subject.academicYear;

    if (dto.academicYear && !isValidAcademicYear(newYear))
      return ErrCode(MessageCode.INVALID_ACADEMIC_YEAR_FORMAT);

    const newSmer = dto.smer?.trim().toUpperCase() ?? subject.smer;

    // Renaming alone is always allowed — the name is not part of subject identity, so only a
    // change to code/year/smer can collide with another subject.
    const keyChanged = newCode !== subject.code
      || newYear !== subject.academicYear
      || newSmer !== subject.smer;
    if (keyChanged) {
      const existingResult = await this.subjectRepo.findByCodeYearSmer(newCode, newYear, newSmer);
      if (!existingResult.ok) return existingResult;
      if (existingResult.value && existingResult.value.id !== subjectId)
        return ErrCode(MessageCode.SUBJECT_ALREADY_EXISTS);
    }

    subject.name = newName;
    subject.code = newCode;
    subject.academicYear = newYear;
    subject.smer = newSmer;
    if (dto.absenceThreshold !== undefined) subject.absenceThreshold = dto.absenceThreshold;
    if (dto.sessionTypeLimits !== undefined) subject.sessionTypeLimits = dto.sessionTypeLimits;
    if (dto.weeklyHours !== undefined) subject.weeklyHours = dto.weeklyHours;
    if (dto.studyProgramId !== undefined) subject.studyProgramId = dto.studyProgramId;
    if (dto.minAttendancePct !== undefined) subject.minAttendancePct = dto.minAttendancePct;
    // Ownership was already verified above via `subjectAssistantRepo.hasAccess(assistantId, ...)`
    // using the JWT-scoped assistantId, so reaching here means this assistant may retune the
    // subject's QR cadence. `null` clears the override and falls back to the global default.
    if (dto.qrRotateIntervalSec !== undefined)
      subject.qrRotateIntervalSec = clampQrRotateInterval(dto.qrRotateIntervalSec);
    if (dto.allowSelfEnrollment !== undefined) subject.allowSelfEnrollment = dto.allowSelfEnrollment;
    const updateResult = await this.subjectRepo.update(subject);
    if (updateResult.ok) await this.invalidateLists([subjectId], assistantId);
    return updateResult;
  }

  async reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>> {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0)
      return ErrCode(MessageCode.SUBJECT_LIST_EMPTY);

    const allResult = await this.subjectRepo.findAllByAssistant(assistantId);
    if (!allResult.ok) return allResult;
    const ownedIds = new Set(allResult.value.map((s) => s.id));
    if (!orderedIds.every((id) => ownedIds.has(id)))
      return ErrCode(MessageCode.SUBJECT_DOES_NOT_BELONG);

    const result = await this.subjectRepo.reorder(assistantId, orderedIds);
    if (result.ok) await this.invalidateLists(orderedIds, assistantId);
    return result;
  }

  async deactivate(assistantId: number, subjectId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (subject.assistant.id !== assistantId) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    subject.isActive = false;
    const updateResult = await this.subjectRepo.update(subject);
    if (!updateResult.ok) return updateResult;
    await this.invalidateLists([subjectId], assistantId);
    return Ok(undefined);
  }

  async activate(assistantId: number, subjectId: number, plan: PlanType = "starter"): Promise<Result<void>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!accessResult.ok || !accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    if (subject.isActive) return ErrCode(MessageCode.SUBJECT_ALREADY_ACTIVE);
    const allResult = await this.subjectRepo.findAllByAssistant(assistantId);
    const activeCount = allResult.ok ? allResult.value.filter((s) => s.isActive).length : 0;
    const maxSubjects = await this.resolveMaxSubjects(plan);
    if (Number.isFinite(maxSubjects) && activeCount >= maxSubjects)
      return ErrCode(MessageCode.PLAN_SUBJECTS_LIMIT_REACHED, { count: maxSubjects });
    subject.isActive = true;
    const updateResult = await this.subjectRepo.update(subject);
    if (!updateResult.ok) return updateResult;
    await this.invalidateLists([subjectId], assistantId);
    return Ok(undefined);
  }

  async getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.subjectRepo.findInactiveByAssistant(assistantId);
  }
}

import type { ISubjectTemplateService } from "../../../Domain/services/subject/ISubjectTemplateService";
import type { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import type { CreateSubjectFromTemplateDto } from "../../../Domain/dto/subject/CreateSubjectFromTemplateDto";
import type { SubjectFromTemplateResult } from "../../../Domain/dto/subject/SubjectFromTemplateResult";
import type { SubjectTemplatePreview } from "../../../Domain/dto/subject/SubjectTemplatePreview";
import type { ISubjectTemplateRepository } from "../../../Domain/repositories/subject/ISubjectTemplateRepository";
import type { PlanType } from "../../../Domain/types";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";

const CONCURRENCY_LIMIT = 5;

/** Extends (rather than replaces) the long-lived `/subjects/from-template` flow. */
export class SubjectTemplateService implements ISubjectTemplateService {
  constructor(
    private readonly subjectService: ISubjectService,
    private readonly templateRepository: ISubjectTemplateRepository,
  ) {}

  async preview(assistantId: number, templateSubjectId: number, targetAcademicYear: string): Promise<Result<SubjectTemplatePreview>> {
    const assistants = await this.subjectService.getSubjectAssistants(assistantId, templateSubjectId);
    if (!assistants.ok) return assistants;
    const owner = assistants.value.find((assistant) => assistant.isOwner);
    if (!owner) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    const preview = await this.templateRepository.preview(templateSubjectId, owner.id, assistantId, targetAcademicYear);
    if (!preview.ok) return preview;
    return Ok({ ...preview.value, assistants: assistants.value.filter((assistant) => !assistant.isOwner).length });
  }

  async createFromTemplate(
    assistantId: number,
    dto: CreateSubjectFromTemplateDto,
    plan?: PlanType,
  ): Promise<Result<SubjectFromTemplateResult>> {
    const {
      templateSubjectId, copyAssistantIds, copyMaterials,
      copySyllabus, copyScoreSheet, copyQuizzes, copyForms, copyPostTemplates, shiftDeadlines,
      ...createDto
    } = dto;

    // This is the authorization boundary for every following bulk copy. It checks ownership or
    // co-assistant membership on the source subject before its id reaches the repository.
    const templateAssistants = await this.subjectService.getSubjectAssistants(assistantId, templateSubjectId);
    if (!templateAssistants.ok) return templateAssistants;

    const created = await this.subjectService.create(assistantId, createDto, plan);
    if (!created.ok) return created;
    const subject = created.value;

    const validAssistantIds = new Set(templateAssistants.value.map((assistant) => assistant.id));
    const assistantsToCopy = copyAssistantIds.filter((id) => validAssistantIds.has(id) && id !== assistantId);
    const assistantResults = await mapWithConcurrency(assistantsToCopy, CONCURRENCY_LIMIT, (targetAssistantId) =>
      this.subjectService.addAssistant(assistantId, subject.id, targetAssistantId),
    );
    const copiedAssistantCount = assistantResults.filter((result) => result.ok).length;

    const templateOwner = templateAssistants.value.find((assistant) => assistant.isOwner);
    if (!templateOwner) {
      return Ok(emptyCloneResult(subject, copiedAssistantCount));
    }

    const copied = await this.templateRepository.copy(
      templateSubjectId,
      subject.id,
      templateOwner.id,
      assistantId,
      subject.academicYear,
      {
        // The defaults preserve existing callers: a scoresheet is cloned, materials remain opt-in.
        copySyllabus: copySyllabus ?? false,
        copyScoreSheet: copyScoreSheet ?? true,
        copyQuizzes: copyQuizzes ?? false,
        copyForms: copyForms ?? false,
        copyMaterials,
        copyPostTemplates: copyPostTemplates ?? false,
        shiftDeadlines: shiftDeadlines ?? true,
      },
    );
    if (!copied.ok) return copied;

    return Ok({
      subject,
      sheetCloned: copied.value.copiedSheetCount > 0,
      clonedColumnCount: copied.value.clonedColumnCount,
      columnCloneIncomplete: false,
      copiedAssistantCount,
      copiedMaterialCount: copied.value.copiedMaterialCount,
      copiedSyllabusWeekCount: copied.value.copiedSyllabusWeekCount,
      copiedSheetCount: copied.value.copiedSheetCount,
      copiedQuizCount: copied.value.copiedQuizCount,
      copiedFormCount: copied.value.copiedFormCount,
      copiedPostTemplateCount: copied.value.copiedPostTemplateCount,
    });
  }
}

function emptyCloneResult(subject: SubjectFromTemplateResult["subject"], copiedAssistantCount: number): SubjectFromTemplateResult {
  return {
    subject, sheetCloned: false, clonedColumnCount: 0, columnCloneIncomplete: false, copiedAssistantCount,
    copiedMaterialCount: 0, copiedSyllabusWeekCount: 0, copiedSheetCount: 0, copiedQuizCount: 0,
    copiedFormCount: 0, copiedPostTemplateCount: 0,
  };
}

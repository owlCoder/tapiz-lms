import type { ISubjectTemplateService } from "../../../Domain/services/subject/ISubjectTemplateService";
import type { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import type { IScoreSheetService } from "../../../Domain/services/scoresheet/IScoreSheetService";
import type { IMaterialService } from "../../../Domain/services/material/IMaterialService";
import type { CreateSubjectFromTemplateDto } from "../../../Domain/dto/subject/CreateSubjectFromTemplateDto";
import type { SubjectFromTemplateResult } from "../../../Domain/dto/subject/SubjectFromTemplateResult";
import type { PlanType } from "../../../Domain/types";
import { Ok, type Result } from "../../../shared/result";
import { remapFormula } from "../../../Domain/utils/remapFormula";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";

const CONCURRENCY_LIMIT = 5;

export class SubjectTemplateService implements ISubjectTemplateService {
  constructor(
    private readonly subjectService: ISubjectService,
    private readonly sheetService: IScoreSheetService,
    private readonly materialService: IMaterialService,
  ) {}

  async createFromTemplate(
    assistantId: number,
    dto: CreateSubjectFromTemplateDto,
    plan?: PlanType,
  ): Promise<Result<SubjectFromTemplateResult>> {
    const { templateSubjectId, copyAssistantIds, copyMaterials, ...createDto } = dto;

    // Access to the template subject is required before anything else — reuses the same
    // membership check getSubjectAssistants already enforces (owner or co-assistant).
    const templateAssistantsResult = await this.subjectService.getSubjectAssistants(assistantId, templateSubjectId);
    if (!templateAssistantsResult.ok) return templateAssistantsResult;

    const createResult = await this.subjectService.create(assistantId, createDto, plan);
    if (!createResult.ok) return createResult;
    const newSubject = createResult.value;

    let sheetCloned = false;
    let clonedColumnCount = 0;
    let columnCloneIncomplete = false;

    const templateSheetsResult = await this.sheetService.listBySubject(assistantId, templateSubjectId);
    if (templateSheetsResult.ok && templateSheetsResult.value.length > 0) {
      // "Most recent" = highest id, matching the ordering convention listBySubject already uses.
      const templateSheet = templateSheetsResult.value.reduce((a, b) => (b.id > a.id ? b : a));
      const templateSheetFullResult = await this.sheetService.getSheet(assistantId, templateSheet.id);

      if (templateSheetFullResult.ok) {
        const templateColumns = templateSheetFullResult.value.columns;
        const newSheetResult = await this.sheetService.createSheet(
          assistantId, newSubject.id, templateSheetFullResult.value.name, createResult.value.academicYear,
        );

        if (newSheetResult.ok) {
          const newSheetId = newSheetResult.value.id;

          // Pass 1: one bulk INSERT creates every column (formula left null, isHidden already
          // set) so each new column gets its serial id before any formula referencing it is
          // rewritten. All-or-nothing: a failed bulk insert clones zero columns.
          const addResult = await this.sheetService.addColumnsBulk(
            assistantId, newSheetId,
            templateColumns.map((col) => ({
              name: col.name, type: col.type, maxPoints: col.maxPoints,
              passThreshold: col.passThreshold, isHidden: col.isHidden,
            })),
          );
          const createdColumns = addResult.ok ? addResult.value : [];

          // Pass 2: now that every new id is known, remap and patch formula columns in one
          // bulk UPDATE (created columns line up index-for-index with templateColumns).
          const idMap = new Map<number, number>(
            templateColumns.slice(0, createdColumns.length).map((col, i) => [col.id, createdColumns[i].id]),
          );
          const formulaEntries = templateColumns
            .slice(0, createdColumns.length)
            .map((col, i) => (col.type === "formula" && col.formula
              ? { colId: createdColumns[i].id, formula: remapFormula(col.formula, idMap) }
              : null))
            .filter((e): e is { colId: number; formula: string } => e !== null);
          if (formulaEntries.length > 0) {
            await this.sheetService.setFormulasBulk(assistantId, newSheetId, formulaEntries);
          }

          sheetCloned = true;
          clonedColumnCount = createdColumns.length;
          columnCloneIncomplete = createdColumns.length < templateColumns.length;
        }
      }
    }

    // Only copy assistants that actually belong to the template subject — ignore stray ids and
    // the requester's own id (they're the new subject's owner already, not a "co-assistant" to add).
    const templateAssistantIds = new Set(templateAssistantsResult.value.map((a) => a.id));
    const validCopyIds = copyAssistantIds.filter((id) => templateAssistantIds.has(id) && id !== assistantId);

    const assistantResults = await mapWithConcurrency(validCopyIds, CONCURRENCY_LIMIT, (targetAssistantId) =>
      this.subjectService.addAssistant(assistantId, newSubject.id, targetAssistantId),
    );
    const copiedAssistantCount = assistantResults.filter((r) => r.ok).length;

    // Materials: metadata only (title/description/folder), created unpublished with no schedule —
    // file attachments deliberately stay behind (they live in per-subject storage scopes and
    // usually change between academic years anyway).
    let copiedMaterialCount = 0;
    if (copyMaterials) {
      // Passes the requesting assistant, so cloning can only read a template they actually teach.
      const templateMaterials = await this.materialService.getBySubjectGrouped(
        templateSubjectId,
        { id: assistantId, role: "assistant" },
      );
      if (templateMaterials.ok) {
        const materialResults = await mapWithConcurrency(templateMaterials.value, CONCURRENCY_LIMIT, (m) =>
          this.materialService.create(assistantId, newSubject.id, {
            title: m.title,
            description: m.description,
            folder: m.folder,
            notifyOnPublish: false,
          }),
        );
        copiedMaterialCount = materialResults.filter((r) => r.ok).length;
      }
    }

    return Ok({
      subject: newSubject, sheetCloned, clonedColumnCount, columnCloneIncomplete, copiedAssistantCount, copiedMaterialCount,
    });
  }
}

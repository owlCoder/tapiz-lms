import type { ISubjectTemplateService } from "../../../Domain/services/subject/ISubjectTemplateService";
import type { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import type { IScoreSheetService } from "../../../Domain/services/scoresheet/IScoreSheetService";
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
  ) {}

  async createFromTemplate(
    assistantId: number,
    dto: CreateSubjectFromTemplateDto,
    plan?: PlanType,
  ): Promise<Result<SubjectFromTemplateResult>> {
    const { templateSubjectId, copyAssistantIds, ...createDto } = dto;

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

          // Pass 1: create every column first (formula left null) so each new column gets its
          // own serial id before any formula referencing it is rewritten. Bounded-concurrency
          // (not sequential) to keep latency reasonable for sheets with many columns, matching
          // SheetService.restoreSnapshot's identical create-then-remap pattern. A failure at
          // index i still lets earlier/later independent creates finish before we stop using
          // results from i onward, so createdColumnIds stays a prefix of templateColumns exactly
          // like the previous sequential-break version — the idMap zip below still holds.
          const addResults = await mapWithConcurrency(templateColumns, CONCURRENCY_LIMIT, (col) =>
            this.sheetService.addColumn(assistantId, newSheetId, col.name, col.type, col.maxPoints, col.passThreshold, null),
          );
          const firstFailureIndex = addResults.findIndex((r) => !r.ok);
          const clonedCount = firstFailureIndex === -1 ? addResults.length : firstFailureIndex;
          const createdColumnIds = addResults.slice(0, clonedCount).map((r) => (r.ok ? r.value.id : -1));

          // Pass 2: now that every new id is known, remap and patch formula columns.
          const idMap = new Map<number, number>(
            templateColumns.slice(0, clonedCount).map((col, i) => [col.id, createdColumnIds[i]]),
          );
          await mapWithConcurrency(createdColumnIds, CONCURRENCY_LIMIT, (newColId, i) => {
            const col = templateColumns[i];
            const updates: Partial<{ formula: string | null; isHidden: boolean }> = { isHidden: col.isHidden };
            if (col.type === "formula" && col.formula) updates.formula = remapFormula(col.formula, idMap);
            return this.sheetService.updateColumn(assistantId, newColId, updates);
          });

          sheetCloned = true;
          clonedColumnCount = clonedCount;
          columnCloneIncomplete = clonedCount < templateColumns.length;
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

    return Ok({
      subject: newSubject, sheetCloned, clonedColumnCount, columnCloneIncomplete, copiedAssistantCount,
    });
  }
}

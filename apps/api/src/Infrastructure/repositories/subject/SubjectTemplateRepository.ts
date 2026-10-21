import { and, asc, eq, inArray, or, sql } from "drizzle-orm";
import type { Db } from "../../db";
import {
  formQuestions, forms, materials, postTemplates, questionBankSubjects, questionBanks,
  questionOptions, questionTagAssignments, questionTags, questions, quizQuestions, quizzes,
  scoreColumns, scoreSheets, subjects, syllabusWeeks,
} from "../../db/schema";
import type { ISubjectTemplateRepository } from "../../../Domain/repositories/subject/ISubjectTemplateRepository";
import type { SubjectTemplateCopyOptions, SubjectTemplateCopyResult, SubjectTemplatePreview } from "../../../Domain/dto/subject/SubjectTemplatePreview";
import { Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { token } from "../../utils/tokenGen";
import { remapFormula } from "../../../Domain/utils/remapFormula";
import { academicYearShiftDays, shiftTemplateDeadline } from "../../../Application/services/subject/academicYearShift";

type CopyOptions = Required<SubjectTemplateCopyOptions>;
type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** Insert individually inside the caller's transaction so MySQL supplies each real generated id. */
async function insertEachId(tx: Transaction, table: any, values: any[]): Promise<number[]> {
  const ids: number[] = [];
  for (const value of values) {
    const inserted = await tx.insert(table).values(value).$returningId();
    const id = inserted[0]?.id;
    if (!Number.isSafeInteger(id)) throw new Error("Template copy insert did not return a generated id");
    ids.push(id);
  }
  return ids;
}

/**
 * Bulk persistence for the existing subject-template flow. Access is deliberately checked by
 * SubjectTemplateService before this repository is reached; every read remains constrained to
 * templateSubjectId, so a cross-subject row can never be copied by id alone.
 */
export class SubjectTemplateRepository implements ISubjectTemplateRepository {
  constructor(private readonly db: Db) {}

  preview(templateSubjectId: number, _templateOwnerId: number, _requesterId: number, targetAcademicYear: string): Promise<Result<SubjectTemplatePreview>> {
    return repoTry("SubjectTemplateRepository.preview", MessageCode.INTERNAL_ERROR, async () => {
      const [sourceSubject, weeks, sheets, columns, quizRows, formRows, materialRows, sourcePostTemplates] = await Promise.all([
        this.db.select({ academicYear: subjects.academicYear }).from(subjects).where(eq(subjects.id, templateSubjectId)).limit(1),
        this.db.select({ id: syllabusWeeks.id }).from(syllabusWeeks).where(eq(syllabusWeeks.subject_id, templateSubjectId)),
        this.db.select({ id: scoreSheets.id }).from(scoreSheets).where(eq(scoreSheets.subject_id, templateSubjectId)),
        this.db.select({ id: scoreColumns.id }).from(scoreColumns)
          .innerJoin(scoreSheets, eq(scoreColumns.sheet_id, scoreSheets.id))
          .where(eq(scoreSheets.subject_id, templateSubjectId)),
        this.db.select({ id: quizzes.id }).from(quizzes).where(eq(quizzes.subject_id, templateSubjectId)),
        this.db.select({ id: forms.id }).from(forms).where(eq(forms.subject_id, templateSubjectId)),
        this.db.select({ id: materials.id }).from(materials).where(eq(materials.subject_id, templateSubjectId)),
        this.db.select({ id: postTemplates.id }).from(postTemplates).where(eq(postTemplates.subject_id, templateSubjectId)),
      ]);
      return {
        syllabusWeeks: weeks.length,
        scoreSheets: sheets.length,
        scoreColumns: columns.length,
        quizzes: quizRows.length,
        forms: formRows.length,
        materials: materialRows.length,
        // Only subject-scoped templates are rollover content. Legacy NULL rows remain global and
        // are intentionally invisible here, so subject access never exposes account-private data.
        postTemplates: sourcePostTemplates.length,
        assistants: 0,
        deadlineShiftDays: academicYearShiftDays(sourceSubject[0]?.academicYear ?? targetAcademicYear, targetAcademicYear),
      };
    });
  }

  copy(
    templateSubjectId: number,
    targetSubjectId: number,
    templateOwnerId: number,
    targetAssistantId: number,
    targetAcademicYear: string,
    options: CopyOptions,
  ): Promise<Result<SubjectTemplateCopyResult>> {
    return this.copyTemplateContent(
      templateSubjectId, targetSubjectId, templateOwnerId, targetAssistantId, targetAcademicYear, options,
    );
  }

  /** Transactional orchestration kept separate from the public repository contract. */
  private copyTemplateContent(
    templateSubjectId: number,
    targetSubjectId: number,
    _templateOwnerId: number,
    targetAssistantId: number,
    targetAcademicYear: string,
    options: CopyOptions,
  ): Promise<Result<SubjectTemplateCopyResult>> {
    return repoTry("SubjectTemplateRepository.copy", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.transaction(async (tx) => {
        // One query per source collection, then bulk inserts. This avoids per-row service calls
        // and keeps the copied content internally consistent if an insert fails.
        const [sourceSubject] = await tx.select({ academicYear: subjects.academicYear }).from(subjects)
          .where(eq(subjects.id, templateSubjectId)).limit(1);
        const sourceSheets = options.copyScoreSheet
          ? await tx.select().from(scoreSheets).where(eq(scoreSheets.subject_id, templateSubjectId)).orderBy(asc(scoreSheets.id))
          : [];
        const sourceColumns = sourceSheets.length > 0
          ? await tx.select().from(scoreColumns).where(inArray(scoreColumns.sheet_id, sourceSheets.map((sheet) => sheet.id))).orderBy(asc(scoreColumns.position), asc(scoreColumns.id))
          : [];
        const sourceMaterials = options.copyMaterials
          ? await tx.select().from(materials).where(eq(materials.subject_id, templateSubjectId)).orderBy(asc(materials.sortOrder), asc(materials.id))
          : [];
        const sourceWeeks = options.copySyllabus
          ? await tx.select().from(syllabusWeeks).where(eq(syllabusWeeks.subject_id, templateSubjectId)).orderBy(asc(syllabusWeeks.weekNumber))
          : [];
        const sourceQuizzes = options.copyQuizzes
          ? await tx.select().from(quizzes).where(eq(quizzes.subject_id, templateSubjectId)).orderBy(asc(quizzes.id))
          : [];
        const sourceForms = options.copyForms
          ? await tx.select().from(forms).where(eq(forms.subject_id, templateSubjectId)).orderBy(asc(forms.id))
          : [];
        const sourceFormQuestions = sourceForms.length > 0
          ? await tx.select().from(formQuestions).where(inArray(formQuestions.formId, sourceForms.map((form) => form.id))).orderBy(asc(formQuestions.position), asc(formQuestions.id))
          : [];
        const sourcePostTemplates = options.copyPostTemplates
          ? await tx.select().from(postTemplates).where(and(eq(postTemplates.subject_id, templateSubjectId), eq(postTemplates.assistant_id, _templateOwnerId))).orderBy(asc(postTemplates.name), asc(postTemplates.id))
          : [];

        const deadlineShift = academicYearShiftDays(sourceSubject?.academicYear ?? targetAcademicYear, targetAcademicYear);
        const materialResult = await this.copyMaterialsAndSyllabus(
          tx, sourceMaterials, sourceWeeks, targetSubjectId, targetAssistantId, deadlineShift, options,
        );
        const scoreSheetResult = await this.copyScoreSheets(
          tx, sourceSheets, sourceColumns, targetSubjectId, targetAssistantId, targetAcademicYear, deadlineShift, options,
        );
        const copiedQuizCount = await this.copyQuizzes(
          tx, templateSubjectId, sourceQuizzes, targetSubjectId, targetAssistantId, deadlineShift, options,
          scoreSheetResult.columnIdMap,
        );

        const copiedFormCount = await this.copyForms(tx, sourceForms, sourceFormQuestions, targetSubjectId, targetAssistantId, deadlineShift, options);
        const copiedPostTemplateCount = await this.copyPostTemplates(tx, sourcePostTemplates, targetSubjectId, targetAssistantId);

        return {
          copiedSyllabusWeekCount: materialResult.copiedSyllabusWeekCount,
          copiedSheetCount: scoreSheetResult.copiedSheetCount,
          copiedQuizCount,
          copiedFormCount,
          copiedMaterialCount: materialResult.copiedMaterialCount,
          copiedPostTemplateCount,
          clonedColumnCount: scoreSheetResult.clonedColumnCount,
        } satisfies SubjectTemplateCopyResult;
      });
      return Ok(result);
    });
  }

  /** Material files stay in the original storage scope; only their subject metadata is copied. */
  private async copyMaterialsAndSyllabus(
    tx: Transaction,
    sourceMaterials: Array<typeof materials.$inferSelect>,
    sourceWeeks: Array<typeof syllabusWeeks.$inferSelect>,
    subjectId: number,
    assistantId: number,
    shift: number,
    options: CopyOptions,
  ): Promise<{ copiedMaterialCount: number; copiedSyllabusWeekCount: number }> {
    const copiedMaterials = await insertEachId(tx, materials, sourceMaterials.map((material) => ({
        title: material.title, description: material.description, folder: material.folder, sortOrder: material.sortOrder,
        subject_id: subjectId, assistant_id: assistantId,
        publishAt: shiftTemplateDeadline(material.publishAt, shift, options.shiftDeadlines),
        expiresAt: shiftTemplateDeadline(material.expiresAt, shift, options.shiftDeadlines),
        lockAfter: shiftTemplateDeadline(material.lockAfter, shift, options.shiftDeadlines),
        notifyOnPublish: false, isLocked: material.isLocked, isPublished: false,
      })));
    const materialIdMap = new Map(sourceMaterials.map((material, index) => [material.id, copiedMaterials[index]]).filter((entry): entry is [number, number] => entry[1] !== undefined));
    const copiedWeeks = await insertEachId(tx, syllabusWeeks, sourceWeeks.map((week) => ({
        subject_id: subjectId, weekNumber: week.weekNumber, title: week.title, description: week.description,
        materialIds: (Array.isArray(week.materialIds) ? week.materialIds : []).flatMap((id) => {
          const copiedId = materialIdMap.get(id as number);
          return copiedId === undefined ? [] : [copiedId];
        }),
      })));
    return { copiedMaterialCount: copiedMaterials.length, copiedSyllabusWeekCount: copiedWeeks.length };
  }

  private async copyScoreSheets(
    tx: Transaction,
    sourceSheets: Array<typeof scoreSheets.$inferSelect>,
    sourceColumns: Array<typeof scoreColumns.$inferSelect>,
    subjectId: number,
    assistantId: number,
    academicYear: string,
    shift: number,
    options: CopyOptions,
  ): Promise<{ copiedSheetCount: number; clonedColumnCount: number; columnIdMap: Map<number, number> }> {
    const copiedSheets = await insertEachId(tx, scoreSheets, sourceSheets.map((sheet) => ({
        name: sheet.name, academicYear, isActive: sheet.isActive, isLocked: false,
        subject_id: subjectId, assistant_id: assistantId,
      })));
    const sheetIdMap = new Map(sourceSheets.map((sheet, index) => [sheet.id, copiedSheets[index]]).filter((entry): entry is [number, number] => entry[1] !== undefined));
    const copiedColumns = await insertEachId(tx, scoreColumns, sourceColumns.map((column) => ({
        name: column.name, type: column.type, formula: null, position: column.position,
        maxPoints: column.maxPoints, passThreshold: column.passThreshold, isHidden: column.isHidden,
        studentVisible: column.studentVisible,
        releaseAt: shiftTemplateDeadline(column.releaseAt, shift, options.shiftDeadlines),
        sheet_id: sheetIdMap.get(column.sheet_id)!,
      })));
    const columnIdMap = new Map(sourceColumns.map((column, index) => [column.id, copiedColumns[index]]).filter((entry): entry is [number, number] => entry[1] !== undefined));
    const formulas = sourceColumns.flatMap((column, index) => column.type === "formula" && column.formula
      ? [{ id: copiedColumns[index], formula: remapFormula(column.formula, columnIdMap) }]
      : []).filter((entry): entry is { id: number; formula: string } => entry.id !== undefined);
    if (formulas.length > 0) {
      const formulaCase = sql`CASE ${sql.join(formulas.map((entry) => sql`WHEN ${scoreColumns.id} = ${entry.id} THEN ${entry.formula}`), sql` `)} END`;
      await tx.update(scoreColumns).set({ formula: formulaCase }).where(inArray(scoreColumns.id, formulas.map((entry) => entry.id)));
    }
    return { copiedSheetCount: copiedSheets.length, clonedColumnCount: copiedColumns.length, columnIdMap };
  }

  private async copyQuizzes(
    tx: Transaction,
    templateSubjectId: number,
    sourceQuizzes: Array<typeof quizzes.$inferSelect>,
    subjectId: number,
    assistantId: number,
    shift: number,
    options: CopyOptions,
    columnIdMap: Map<number, number>,
  ): Promise<number> {
    if (sourceQuizzes.length === 0) return 0;
    const sourceQuizQuestions = await tx.select().from(quizQuestions)
      .where(inArray(quizQuestions.quiz_id, sourceQuizzes.map((quiz) => quiz.id)))
      .orderBy(asc(quizQuestions.position), asc(quizQuestions.id));
    // A bank is eligible only when it belongs to, or has an explicit subject link for,
    // the template. Raw quiz references are never queried directly, so malformed foreign
    // ids are quietly dropped without probing another subject's private bank.
    const sourceBanks = await tx.select({ bank: questionBanks }).from(questionBanks)
      .leftJoin(questionBankSubjects, and(
        eq(questionBankSubjects.bank_id, questionBanks.id),
        eq(questionBankSubjects.subject_id, templateSubjectId),
      ))
      .where(or(
        eq(questionBanks.subject_id, templateSubjectId),
        eq(questionBankSubjects.subject_id, templateSubjectId),
      ))
      .groupBy(questionBanks.id)
      .orderBy(asc(questionBanks.id));
    const eligibleBanks = sourceBanks.map((row) => row.bank);
    const sourceQuestions = eligibleBanks.length > 0
      ? await tx.select().from(questions).where(inArray(questions.bank_id, eligibleBanks.map((bank) => bank.id))).orderBy(asc(questions.position), asc(questions.id))
      : [];
    const sourceOptions = sourceQuestions.length > 0
      ? await tx.select().from(questionOptions).where(inArray(questionOptions.question_id, sourceQuestions.map((question) => question.id))).orderBy(asc(questionOptions.position), asc(questionOptions.id))
      : [];
    const sourceTags = eligibleBanks.length > 0
      ? await tx.select().from(questionTags).where(inArray(questionTags.bank_id, eligibleBanks.map((bank) => bank.id))).orderBy(asc(questionTags.id))
      : [];
    const sourceAssignments = sourceQuestions.length > 0
      ? await tx.select().from(questionTagAssignments).where(inArray(questionTagAssignments.question_id, sourceQuestions.map((question) => question.id)))
      : [];
    const copiedBanks = await insertEachId(tx, questionBanks, eligibleBanks.map((bank) => ({ name: bank.name, subject_id: subjectId, assistant_id: assistantId })));
    const bankIdMap = new Map(eligibleBanks.map((bank, index) => [bank.id, copiedBanks[index]]).filter((entry): entry is [number, number] => entry[1] !== undefined));
    if (copiedBanks.length > 0) {
      await tx.insert(questionBankSubjects).values(copiedBanks.map((bankId) => ({ bank_id: bankId, subject_id: subjectId, linked_by_assistant_id: assistantId })));
    }
    const copiedQuestions = await insertEachId(tx, questions, sourceQuestions.map((question) => ({
        bank_id: bankIdMap.get(question.bank_id)!, text: question.text, type: question.type, points: question.points,
        explanation: question.explanation, position: question.position,
      })));
    const questionIdMap = new Map(sourceQuestions.map((question, index) => [question.id, copiedQuestions[index]]).filter((entry): entry is [number, number] => entry[1] !== undefined));
    if (sourceOptions.length > 0) {
      await tx.insert(questionOptions).values(sourceOptions.map((option) => ({
        question_id: questionIdMap.get(option.question_id)!, text: option.text, is_correct: option.is_correct, position: option.position,
      })));
    }
    const copiedTags = await insertEachId(tx, questionTags, sourceTags.map((tag) => ({ bank_id: bankIdMap.get(tag.bank_id)!, name: tag.name, color: tag.color })));
    const tagIdMap = new Map(sourceTags.map((tag, index) => [tag.id, copiedTags[index]]).filter((entry): entry is [number, number] => entry[1] !== undefined));
    // Rows copied from before the (question_id, tag_id) primary key may repeat a pair.
    const copiedPairs = new Set<string>();
    const copiedAssignments = sourceAssignments.flatMap((assignment) => {
      const questionId = questionIdMap.get(assignment.question_id);
      const tagId = tagIdMap.get(assignment.tag_id);
      if (!questionId || !tagId || copiedPairs.has(`${questionId}:${tagId}`)) return [];
      copiedPairs.add(`${questionId}:${tagId}`);
      return [{ question_id: questionId, tag_id: tagId }];
    });
    if (copiedAssignments.length > 0) await tx.insert(questionTagAssignments).values(copiedAssignments);
    const copiedQuizzes = await insertEachId(tx, quizzes, sourceQuizzes.map((quiz) => ({
      title: quiz.title, subject_id: subjectId, assistant_id: assistantId,
      opensAt: shiftTemplateDeadline(quiz.opensAt, shift, options.shiftDeadlines),
      closesAt: shiftTemplateDeadline(quiz.closesAt, shift, options.shiftDeadlines),
      durationMinutes: quiz.durationMinutes, maxAttempts: quiz.maxAttempts, shuffleQuestions: quiz.shuffleQuestions,
      shuffleOptions: quiz.shuffleOptions, showResultsAfter: quiz.showResultsAfter, showDetailedResults: quiz.showDetailedResults,
      scoreColumnId: quiz.scoreColumnId === null ? null : (columnIdMap.get(quiz.scoreColumnId) ?? null),
      penaltyPercent: quiz.penaltyPercent, drawCount: quiz.drawCount, drawMode: quiz.drawMode,
      drawBankId: quiz.drawBankId === null ? null : (bankIdMap.get(quiz.drawBankId) ?? null),
      drawTagIds: Array.isArray(quiz.drawTagIds) ? quiz.drawTagIds.flatMap((id) => tagIdMap.get(id) ?? []) : null,
      isPractice: quiz.isPractice, lockdownMode: quiz.lockdownMode,
    })));
    const quizIdMap = new Map(sourceQuizzes.map((quiz, index) => [quiz.id, copiedQuizzes[index]]).filter((entry): entry is [number, number] => entry[1] !== undefined));
    const copiedQuizQuestions = eligibleQuizQuestionLinks(sourceQuizQuestions, questionIdMap).flatMap((row) => {
      const quizId = quizIdMap.get(row.quiz_id);
      const questionId = questionIdMap.get(row.question_id);
      return quizId && questionId ? [{ quiz_id: quizId, question_id: questionId, position: row.position }] : [];
    });
    if (copiedQuizQuestions.length > 0) await tx.insert(quizQuestions).values(copiedQuizQuestions);
    return copiedQuizzes.length;
  }

  private async copyForms(tx: Transaction, sourceForms: Array<typeof forms.$inferSelect>, sourceQuestions: Array<typeof formQuestions.$inferSelect>, subjectId: number, assistantId: number, shift: number, options: CopyOptions): Promise<number> {
    if (sourceForms.length === 0) return 0;
    const copied = await insertEachId(tx, forms, sourceForms.map((form) => ({ title: form.title, description: form.description, publicToken: token(), isActive: form.isActive, isResultsPublic: form.isResultsPublic, openAt: shiftTemplateDeadline(form.openAt, shift, options.shiftDeadlines), closeAt: shiftTemplateDeadline(form.closeAt, shift, options.shiftDeadlines), assistantId, subject_id: subjectId })));
    const ids = new Map(sourceForms.map((form, i) => [form.id, copied[i]]));
    if (sourceQuestions.length > 0) await tx.insert(formQuestions).values(sourceQuestions.map((question) => ({ formId: ids.get(question.formId)!, label: question.label, type: question.type, required: question.required, options: question.options, position: question.position, condition: question.condition })));
    return copied.length;
  }

  private async copyPostTemplates(tx: Transaction, source: Array<typeof postTemplates.$inferSelect>, subjectId: number, assistantId: number): Promise<number> {
    if (source.length === 0) return 0;
    const existing = await tx.select({ name: postTemplates.name, title: postTemplates.title, content: postTemplates.content }).from(postTemplates).where(and(eq(postTemplates.assistant_id, assistantId), eq(postTemplates.subject_id, subjectId)));
    const keys = new Set(existing.map((item) => `${item.name}\u0000${item.title}\u0000${item.content}`));
    const fresh = source.filter((item) => !keys.has(`${item.name}\u0000${item.title}\u0000${item.content}`));
    if (fresh.length > 0) await tx.insert(postTemplates).values(fresh.map((item) => ({ assistant_id: assistantId, subject_id: subjectId, name: item.name, title: item.title, content: item.content })));
    return fresh.length;
  }
}

/** Defense in depth for stale/corrupt quiz rows that reference a bank outside the template scope. */
export function eligibleQuizQuestionLinks<T extends { question_id: number }>(rows: T[], eligibleQuestions: Map<number, number>): T[] {
  return rows.filter((row) => eligibleQuestions.has(row.question_id));
}

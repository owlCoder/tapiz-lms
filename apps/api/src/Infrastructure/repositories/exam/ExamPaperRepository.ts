import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  examPaperPackages,
  examPaperQuestions,
  examPaperVariants,
  type ExamPaperPackageRow,
  type ExamPaperQuestionRow,
  type ExamPaperVariantRow,
  type StoredExamPaperExportMetadata,
} from "../../db/schema";
import type { IExamPaperRepository } from "../../../Domain/repositories/exam/IExamPaperRepository";
import type {
  ExamPaperExportMetadata,
  ExamPaperPackageDto,
  ExamPaperPackageSummaryDto,
  ExamPaperQuestionSnapshot,
  ExamPaperSnapshotInput,
  ExamPaperVariantDto,
} from "../../../Domain/dto/exam/ExamDto";
import { ErrCode, ErrCodeFrom, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { finalizeExamPaperStatus } from "../../../Domain/services/exam/examPaperAssembly";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function mapExportMetadata(value: StoredExamPaperExportMetadata): ExamPaperExportMetadata {
  return {
    answerKey: { ...value.answerKey, generatedAt: value.answerKey.generatedAt ? new Date(value.answerKey.generatedAt) : null },
    printPackage: { ...value.printPackage, generatedAt: value.printPackage.generatedAt ? new Date(value.printPackage.generatedAt) : null },
  };
}

function mapQuestion(row: ExamPaperQuestionRow): ExamPaperQuestionSnapshot {
  return {
    id: row.id,
    sourceQuestionId: row.source_question_id,
    position: row.position,
    text: row.text,
    type: row.type as ExamPaperQuestionSnapshot["type"],
    points: row.points,
    explanation: row.explanation,
    options: row.options,
    outcome: row.outcome,
    topic: row.topic,
    difficulty: row.difficulty as ExamPaperQuestionSnapshot["difficulty"],
  };
}

function mapVariant(row: ExamPaperVariantRow): ExamPaperVariantDto {
  return {
    id: row.id,
    variantNumber: row.variant_number,
    seed: row.seed,
    questionIds: row.question_ids,
    optionOrders: row.option_orders,
  };
}

function mapSummary(row: ExamPaperPackageRow, questionCount: number, totalPoints: number): ExamPaperPackageSummaryDto {
  return {
    id: row.id,
    subjectId: row.subject_id,
    examTermId: row.exam_term_id,
    title: row.title,
    status: row.status as ExamPaperPackageSummaryDto["status"],
    version: row.version,
    variantCount: row.variant_count,
    questionCount,
    totalPoints,
    createdBy: row.created_by,
    createdAt: row.created_at,
    finalizedAt: row.finalized_at,
  };
}

function mapPackage(
  row: ExamPaperPackageRow,
  questionRows: ExamPaperQuestionRow[],
  variantRows: ExamPaperVariantRow[],
  blueprint: ExamPaperPackageDto["blueprint"],
): ExamPaperPackageDto {
  const questions = questionRows.map(mapQuestion);
  return {
    ...mapSummary(row, questions.length, questions.reduce((sum, question) => sum + question.points, 0)),
    seed: row.seed,
    snapshotHash: row.snapshot_hash,
    questions,
    variants: variantRows.map(mapVariant),
    exportMetadata: mapExportMetadata(row.export_metadata),
    blueprint,
  };
}

export class ExamPaperRepository implements IExamPaperRepository {
  constructor(private readonly db: Db) {}

  async listBySubject(subjectId: number): Promise<Result<ExamPaperPackageSummaryDto[]>> {
    return repoTry("ExamPaperRepository.listBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({
          pkg: examPaperPackages,
          questionCount: sql<number>`COUNT(${examPaperQuestions.id})`,
          totalPoints: sql<number>`COALESCE(SUM(${examPaperQuestions.points}), 0)`,
        })
        .from(examPaperPackages)
        .leftJoin(examPaperQuestions, eq(examPaperQuestions.package_id, examPaperPackages.id))
        .where(eq(examPaperPackages.subject_id, subjectId))
        .groupBy(examPaperPackages.id)
        .orderBy(sql`${examPaperPackages.created_at} DESC`);
      return rows.map((row) => mapSummary(row.pkg, Number(row.questionCount), Number(row.totalPoints)));
    });
  }

  async getById(packageId: number): Promise<Result<ExamPaperPackageDto>> {
    return repoTry("ExamPaperRepository.getById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(examPaperPackages).where(eq(examPaperPackages.id, packageId));
      if (!row) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);

      const [questionRows, variantRows] = await Promise.all([
        this.db.select().from(examPaperQuestions).where(eq(examPaperQuestions.package_id, packageId)).orderBy(asc(examPaperQuestions.position)),
        this.db.select().from(examPaperVariants).where(eq(examPaperVariants.package_id, packageId)).orderBy(asc(examPaperVariants.variant_number)),
      ]);
      return mapPackage(row, questionRows, variantRows, {
        packageId: row.id,
        subjectId: row.subject_id,
        totalQuestions: questionRows.length,
        totalPoints: questionRows.reduce((sum, question) => sum + question.points, 0),
        outcomes: [],
        topics: [],
        difficulties: [],
        matrix: [],
      });
    });
  }

  async createSnapshot(createdBy: number, input: ExamPaperSnapshotInput): Promise<Result<ExamPaperPackageDto>> {
    try {
      return Ok(await this.db.transaction(async (tx) => {
        const packageRow = await insertAndReturn(tx, examPaperPackages, {
          subject_id: input.subjectId,
          exam_term_id: input.examTermId,
          title: input.title,
          bank_id: input.bankId,
          status: "draft",
          version: 1,
          seed: input.seed,
          variant_count: input.variantCount,
          snapshot_hash: input.snapshotHash,
          export_metadata: input.exportMetadata as StoredExamPaperExportMetadata,
          created_by: createdBy,
        });

        await tx.insert(examPaperQuestions).values(input.questions.map((question) => ({
          package_id: packageRow.id,
          source_question_id: question.sourceQuestionId,
          position: question.position,
          text: question.text,
          type: question.type,
          points: question.points,
          explanation: question.explanation,
          options: question.options,
          outcome: question.outcome,
          topic: question.topic,
          difficulty: question.difficulty,
        })));

        const questionRows = await tx.select().from(examPaperQuestions)
          .where(eq(examPaperQuestions.package_id, packageRow.id))
          .orderBy(asc(examPaperQuestions.position));
        const questionIdBySourceId = new Map(questionRows.map((question) => [question.source_question_id, question.id]));

        await tx.insert(examPaperVariants).values(input.variants.map((variant) => ({
          package_id: packageRow.id,
          variant_number: variant.variantNumber,
          seed: variant.seed,
          question_ids: variant.questionIds.map((sourceOrPackageId) => questionIdBySourceId.get(sourceOrPackageId) ?? sourceOrPackageId),
          option_orders: Object.fromEntries(Object.entries(variant.optionOrders).map(([sourceOrPackageId, optionIds]) => [
            String(questionIdBySourceId.get(Number(sourceOrPackageId)) ?? sourceOrPackageId),
            optionIds,
          ])),
        })));

        const variantRows = await tx.select().from(examPaperVariants)
          .where(eq(examPaperVariants.package_id, packageRow.id))
          .orderBy(asc(examPaperVariants.variant_number));
        return mapPackage(packageRow, questionRows, variantRows, {
          packageId: packageRow.id,
          subjectId: packageRow.subject_id,
          totalQuestions: input.questions.length,
          totalPoints: input.questions.reduce((sum, question) => sum + question.points, 0),
          outcomes: [],
          topics: [],
          difficulties: [],
          matrix: [],
        });
      }));
    } catch (error) {
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }

  async finalize(packageId: number, finalizedBy: number): Promise<Result<ExamPaperPackageDto>> {
    return repoTry("ExamPaperRepository.finalize", MessageCode.INTERNAL_ERROR, async () => {
      const [current] = await this.db.select().from(examPaperPackages).where(eq(examPaperPackages.id, packageId));
      if (!current) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
      const transition = finalizeExamPaperStatus(current.status as "draft" | "finalized");
      if (!transition) return this.getById(packageId);

      const finalizedAt = new Date();
      const readyMetadata: StoredExamPaperExportMetadata = {
        answerKey: { ...current.export_metadata.answerKey, status: "ready", generatedAt: finalizedAt.toISOString() },
        printPackage: { ...current.export_metadata.printPackage, status: "ready", generatedAt: finalizedAt.toISOString() },
      };
      const [updated] = await updateAndReturn(this.db, examPaperPackages, {
        status: "finalized",
        version: sql`${examPaperPackages.version} + ${transition.versionDelta}`,
        finalized_by: finalizedBy,
        finalized_at: finalizedAt,
        export_metadata: readyMetadata,
      }, and(eq(examPaperPackages.id, packageId), eq(examPaperPackages.status, "draft"))!);

      if (!updated) return this.getById(packageId);
      return this.getById(updated.id);
    });
  }
}

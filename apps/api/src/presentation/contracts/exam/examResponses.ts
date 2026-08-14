import { z } from "zod";
import { compareOpSchema } from "../../schemas/exam/examSchemas";

/** Mirrors `Domain/dto/exam/ExamDto.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const examTermSchema = z.object({
  id: z.int(),
  subjectId: z.int(),
  name: z.string(),
  examAt: z.string(),
  location: z.string(),
  registrationDeadline: z.string().nullable(),
  maxSeats: z.int().nullable(),
  notes: z.string(),
  createdBy: z.int(),
  createdAt: z.string(),
  registeredCount: z.int(),
});

export const examTermListSchema = z.array(examTermSchema);

export const studentExamTermSchema = examTermSchema.extend({
  subjectName: z.string(),
  isRegistered: z.boolean(),
  assignedSlotAt: z.string().nullable(),
});

export const studentExamTermListSchema = z.array(studentExamTermSchema);

export const examRegistrationSchema = z.object({
  id: z.int(),
  studentId: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  smer: z.string(),
  registeredAt: z.string(),
  assignedSlotAt: z.string().nullable(),
});

export const examRegistrationListSchema = z.array(examRegistrationSchema);

export const examOkResultSchema = z.object({
  ok: z.literal(true),
});

export const eligibilityConditionResponseSchema = z.object({
  id: z.int(),
  sheetId: z.int(),
  columnId: z.int(),
  columnName: z.string(),
  operator: compareOpSchema,
  thresholdValue: z.number(),
});

export const eligibilityConditionListSchema = z.array(eligibilityConditionResponseSchema);

export const examSeatAssignmentSchema = z.object({
  studentId: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  indexNumber: z.int(),
  seatNumber: z.int(),
});

export const examSeatingChartSchema = z.array(examSeatAssignmentSchema);

const examPaperDifficultyResponseSchema = z.enum(["unspecified", "easy", "medium", "hard"]);

export const examPaperQuestionSchema = z.object({
  id: z.int(),
  sourceQuestionId: z.int(),
  position: z.int(),
  text: z.string(),
  type: z.enum(["single", "multiple", "truefalse"]),
  points: z.number(),
  explanation: z.string().nullable(),
  options: z.array(z.object({
    id: z.int(),
    text: z.string(),
    isCorrect: z.boolean(),
    position: z.int(),
  })),
  outcome: z.string().nullable(),
  topic: z.string().nullable(),
  difficulty: examPaperDifficultyResponseSchema,
});

export const examPaperVariantSchema = z.object({
  id: z.int(),
  variantNumber: z.int(),
  seed: z.string(),
  questionIds: z.array(z.int()),
  optionOrders: z.record(z.string(), z.array(z.int())),
});

const examPaperExportDescriptorSchema = z.object({
  format: z.literal("json"),
  status: z.enum(["pending", "ready"]),
  contentHash: z.string(),
  generatedAt: z.string().nullable(),
});

export const examPaperExportMetadataSchema = z.object({
  answerKey: examPaperExportDescriptorSchema,
  printPackage: examPaperExportDescriptorSchema,
});

const assessmentBlueprintBucketSchema = z.object({
  key: z.string(),
  questionCount: z.int(),
  points: z.number(),
  percentage: z.number(),
});

const assessmentBlueprintMatrixCellSchema = z.object({
  outcome: z.string().nullable(),
  topic: z.string().nullable(),
  difficulty: examPaperDifficultyResponseSchema,
  questionCount: z.int(),
  points: z.number(),
});

export const assessmentBlueprintSchema = z.object({
  packageId: z.int(),
  subjectId: z.int(),
  totalQuestions: z.int(),
  totalPoints: z.number(),
  outcomes: z.array(assessmentBlueprintBucketSchema),
  topics: z.array(assessmentBlueprintBucketSchema),
  difficulties: z.array(assessmentBlueprintBucketSchema),
  matrix: z.array(assessmentBlueprintMatrixCellSchema),
});

export const examPaperPackageSummarySchema = z.object({
  id: z.int(),
  subjectId: z.int(),
  examTermId: z.int().nullable(),
  title: z.string(),
  status: z.enum(["draft", "finalized"]),
  version: z.int(),
  variantCount: z.int(),
  questionCount: z.int(),
  totalPoints: z.number(),
  createdBy: z.int(),
  createdAt: z.string(),
  finalizedAt: z.string().nullable(),
});

export const examPaperPackageSchema = examPaperPackageSummarySchema.extend({
  seed: z.string(),
  snapshotHash: z.string(),
  questions: z.array(examPaperQuestionSchema),
  variants: z.array(examPaperVariantSchema),
  exportMetadata: examPaperExportMetadataSchema,
  blueprint: assessmentBlueprintSchema,
});

export const examPaperPackageListSchema = z.array(examPaperPackageSummarySchema);

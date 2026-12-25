import type { CompareOp } from "../../utils/evalFormula";

/** One exam term (`exam_terms` row) with its current registration count. */
export interface ExamTermDto {
  id: number;
  subjectId: number;
  name: string;
  examAt: Date;
  location: string;
  registrationDeadline: Date | null;
  maxSeats: number | null;
  notes: string;
  createdBy: number;
  createdAt: Date;
  registeredCount: number;
}

/** Student-facing view of a term: adds the subject name and own registration status. */
export interface StudentExamTermDto extends ExamTermDto {
  subjectName: string;
  isRegistered: boolean;
  assignedSlotAt: Date | null;
}

/** One registration row as the assistant sees it (who registered, when). */
export interface ExamRegistrationDto {
  id: number;
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  enrollmentYear: number;
  smer: string;
  registeredAt: Date;
  assignedSlotAt: Date | null;
}

export interface CreateExamTermDto {
  name: string;
  examAt: Date;
  location?: string;
  registrationDeadline?: Date | null;
  maxSeats?: number | null;
  notes?: string;
}

export interface UpdateExamTermDto {
  name?: string;
  examAt?: Date;
  location?: string;
  registrationDeadline?: Date | null;
  maxSeats?: number | null;
  notes?: string;
}

/**
 * One registration gate on a term: the student's computed value in `columnId` must satisfy
 * `<operator> thresholdValue`. `columnName` is denormalized (joined) for display only.
 */
export interface EligibilityConditionDto {
  id: number;
  sheetId: number;
  columnId: number;
  columnName: string;
  operator: CompareOp;
  thresholdValue: number;
}

/** Replace-all payload: the term's full new condition list (empty array clears the gate). */
export interface SetEligibilityConditionsDto {
  conditions: {
    sheetId: number;
    columnId: number;
    operator: CompareOp;
    thresholdValue: number;
  }[];
}

/** One seat assignment row, as generated/read for a term's seating chart. */
export interface ExamSeatAssignmentDto {
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  seatNumber: number;
}

export const examPaperStatuses = ["draft", "finalized"] as const;
export type ExamPaperStatus = (typeof examPaperStatuses)[number];

export const examPaperDifficulties = ["unspecified", "easy", "medium", "hard"] as const;
export type ExamPaperDifficulty = (typeof examPaperDifficulties)[number];

export interface ExamPaperOptionSnapshot {
  id: number;
  text: string;
  isCorrect: boolean;
  position: number;
}

export interface ExamPaperQuestionSnapshot {
  id: number;
  sourceQuestionId: number;
  position: number;
  text: string;
  type: "single" | "multiple" | "truefalse";
  points: number;
  explanation: string | null;
  options: ExamPaperOptionSnapshot[];
  outcome: string | null;
  topic: string | null;
  difficulty: ExamPaperDifficulty;
}

export interface ExamPaperVariantDto {
  id: number;
  variantNumber: number;
  seed: string;
  questionIds: number[];
  optionOrders: Record<string, number[]>;
}

export interface ExamPaperExportDescriptor {
  format: "json";
  status: "pending" | "ready";
  contentHash: string;
  generatedAt: Date | null;
}

export interface ExamPaperExportMetadata {
  answerKey: ExamPaperExportDescriptor;
  printPackage: ExamPaperExportDescriptor;
}

export interface AssessmentBlueprintBucketDto {
  key: string;
  questionCount: number;
  points: number;
  percentage: number;
}

export interface AssessmentBlueprintMatrixCellDto {
  outcome: string | null;
  topic: string | null;
  difficulty: ExamPaperDifficulty;
  questionCount: number;
  points: number;
}

export interface AssessmentBlueprintDto {
  packageId: number;
  subjectId: number;
  totalQuestions: number;
  totalPoints: number;
  outcomes: AssessmentBlueprintBucketDto[];
  topics: AssessmentBlueprintBucketDto[];
  difficulties: AssessmentBlueprintBucketDto[];
  matrix: AssessmentBlueprintMatrixCellDto[];
}

export interface ExamPaperPackageSummaryDto {
  id: number;
  subjectId: number;
  examTermId: number | null;
  title: string;
  status: ExamPaperStatus;
  version: number;
  variantCount: number;
  questionCount: number;
  totalPoints: number;
  createdBy: number;
  createdAt: Date;
  finalizedAt: Date | null;
}

export interface ExamPaperPackageDto extends ExamPaperPackageSummaryDto {
  seed: string;
  snapshotHash: string;
  questions: ExamPaperQuestionSnapshot[];
  variants: ExamPaperVariantDto[];
  exportMetadata: ExamPaperExportMetadata;
  blueprint: AssessmentBlueprintDto;
}

export interface CreateExamPaperPackageDto {
  title: string;
  examTermId?: number | null;
  bankId: number;
  variantCount: number;
  seed?: string;
  questions: Array<{
    questionId: number;
    outcome?: string | null;
    topic?: string | null;
    difficulty?: ExamPaperDifficulty;
  }>;
}

export interface ExamPaperSnapshotInput {
  subjectId: number;
  examTermId: number | null;
  title: string;
  bankId: number;
  seed: string;
  variantCount: number;
  snapshotHash: string;
  questions: ExamPaperQuestionSnapshot[];
  variants: Array<Omit<ExamPaperVariantDto, "id">>;
  exportMetadata: ExamPaperExportMetadata;
}

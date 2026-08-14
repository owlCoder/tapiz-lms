import { examsApi } from "../../client/generatedApi";
import apiClient from "../../client/apiClient";

/** Wire shape of one exam term (`apps/api` `examResponses.ts`). */
export interface ExamTerm {
  id: number;
  subjectId: number;
  name: string;
  examAt: string;
  location: string;
  registrationDeadline: string | null;
  maxSeats: number | null;
  notes: string;
  createdBy: number;
  createdAt: string;
  registeredCount: number;
}

export interface StudentExamTerm extends ExamTerm {
  subjectName: string;
  isRegistered: boolean;
  assignedSlotAt: string | null;
}

export interface ExamRegistration {
  id: number;
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  enrollmentYear: number;
  smer: string;
  registeredAt: string;
  assignedSlotAt: string | null;
}

export interface CreateExamTermPayload {
  name: string;
  examAt: string;
  location?: string;
  registrationDeadline?: string | null;
  maxSeats?: number | null;
  notes?: string;
}

export type UpdateExamTermPayload = Partial<CreateExamTermPayload>;

/** Same operator vocabulary as the API's scoresheet formula engine (`evalFormula.ts`). */
export type CompareOp = "!=" | "==" | "<=" | ">=" | "<" | ">";

/** One registration gate on a term; `columnName` is denormalized for display. */
export interface EligibilityCondition {
  id: number;
  sheetId: number;
  columnId: number;
  columnName: string;
  operator: CompareOp;
  thresholdValue: number;
}

export interface SetEligibilityConditionsPayload {
  conditions: {
    sheetId: number;
    columnId: number;
    operator: CompareOp;
    thresholdValue: number;
  }[];
}

/** One seat assignment row, as generated/read for a term's seating chart. */
export interface ExamSeatAssignment {
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  seatNumber: number;
}

export type ExamPaperStatus = "draft" | "finalized";
export type ExamPaperDifficulty = "unspecified" | "easy" | "medium" | "hard";

export interface CreateExamPaperPackagePayload {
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

export interface ExamPaperPackageSummary {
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
  createdAt: string;
  finalizedAt: string | null;
}

export interface AssessmentBlueprintBucket {
  key: string;
  questionCount: number;
  points: number;
  percentage: number;
}

export interface AssessmentBlueprintMatrixCell {
  outcome: string | null;
  topic: string | null;
  difficulty: ExamPaperDifficulty;
  questionCount: number;
  points: number;
}

export interface AssessmentBlueprint {
  packageId: number;
  subjectId: number;
  totalQuestions: number;
  totalPoints: number;
  outcomes: AssessmentBlueprintBucket[];
  topics: AssessmentBlueprintBucket[];
  difficulties: AssessmentBlueprintBucket[];
  matrix: AssessmentBlueprintMatrixCell[];
}

export interface ExamPaperPackage extends ExamPaperPackageSummary {
  seed: string;
  snapshotHash: string;
  questions: Array<{
    id: number;
    sourceQuestionId: number;
    position: number;
    text: string;
    type: "single" | "multiple" | "truefalse";
    points: number;
    explanation: string | null;
    options: Array<{ id: number; text: string; isCorrect: boolean; position: number }>;
    outcome: string | null;
    topic: string | null;
    difficulty: ExamPaperDifficulty;
  }>;
  variants: Array<{ id: number; variantNumber: number; seed: string; questionIds: number[]; optionOrders: Record<string, number[]> }>;
  exportMetadata: {
    answerKey: { format: "json"; status: "pending" | "ready"; contentHash: string; generatedAt: string | null };
    printPackage: { format: "json"; status: "pending" | "ready"; contentHash: string; generatedAt: string | null };
  };
  blueprint: AssessmentBlueprint;
}

/**
 * Delegates to the generated `ExamsApi` client (`client/generatedApi.ts`). Methods return the
 * raw `AxiosResponse` promise (not unwrapped) — consumers call `.then(r => r.data)` themselves,
 * matching every other resource facade.
 */
export const examService = {
  listTerms: (subjectId: number) => examsApi.examTermList(subjectId),
  createTerm: (subjectId: number, payload: CreateExamTermPayload) => examsApi.examTermCreate(subjectId, payload),
  updateTerm: (termId: number, payload: UpdateExamTermPayload) => examsApi.examTermUpdate(termId, payload),
  deleteTerm: (termId: number) => examsApi.examTermDelete(termId),
  listRegistrations: (termId: number) => examsApi.examRegistrationList(termId),
  myTerms: () => examsApi.examMyTerms(),
  /** `confirmConflict: true` skips the overlapping-exam-time warning after the student confirms. */
  register: (termId: number, confirmConflict = false) => examsApi.examRegister(termId, { confirmConflict }),
  unregister: (termId: number) => examsApi.examUnregister(termId),
  assignSlot: (termId: number, registrationId: number, payload: { assignedSlotAt: string | null }) =>
    examsApi.examAssignSlot(termId, registrationId, payload),
  listEligibility: (termId: number) => examsApi.examEligibilityList(termId),
  /** Replace-all: sends the term's full new condition list (empty array clears the gate). */
  setEligibility: (termId: number, payload: SetEligibilityConditionsPayload) =>
    examsApi.examEligibilitySet(termId, payload),
  /** Regenerates the term's seating chart from its current registration list (409 if over capacity). */
  generateSeating: (termId: number) => examsApi.examSeatingGenerate(termId),
  getSeating: (termId: number) => examsApi.examSeatingList(termId),
  listPaperPackages: (subjectId: number) => apiClient.get<ExamPaperPackageSummary[]>(`/exams/subjects/${subjectId}/papers`),
  createPaperPackage: (subjectId: number, payload: CreateExamPaperPackagePayload) =>
    apiClient.post<ExamPaperPackage>(`/exams/subjects/${subjectId}/papers`, payload),
  getPaperPackage: (packageId: number) => apiClient.get<ExamPaperPackage>(`/exams/papers/${packageId}`),
  finalizePaperPackage: (packageId: number) => apiClient.post<ExamPaperPackage>(`/exams/papers/${packageId}/finalize`),
  getAssessmentBlueprint: (packageId: number) => apiClient.get<AssessmentBlueprint>(`/exams/papers/${packageId}/blueprint`),
};

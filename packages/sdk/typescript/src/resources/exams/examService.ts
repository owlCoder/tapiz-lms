import { examsApi } from "../../client/generatedApi";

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
};

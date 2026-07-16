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
  register: (termId: number) => examsApi.examRegister(termId),
  unregister: (termId: number) => examsApi.examUnregister(termId),
};

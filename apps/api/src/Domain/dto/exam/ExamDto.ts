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

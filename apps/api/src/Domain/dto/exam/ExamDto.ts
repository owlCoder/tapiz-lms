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

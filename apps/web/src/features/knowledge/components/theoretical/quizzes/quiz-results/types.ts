import type { StudentAttemptRowDto } from "../../../../models/Quiz";

export interface StudentGroup {
  studentId: number;
  studentName: string;
  indexLabel: string;
  attempts: StudentAttemptRowDto[];
  best: StudentAttemptRowDto;
}

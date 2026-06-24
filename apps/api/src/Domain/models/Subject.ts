import { Assistant } from "./Assistant";
import { Session } from "./Session";
import { StudentSubject } from "./StudentSubject";
import { SubjectAssistant } from "./SubjectAssistant";

export class Subject {
  id!: number;
  name!: string;
  code!: string;
  academicYear!: string;
  sortOrder!: number;
  absenceThreshold!: number;
  sessionTypeLimits!: Record<string, number>;
  isActive!: boolean;
  allowSelfEnrollment!: boolean;
  smer!: string;
  createdAt!: Date;
  assistant_id!: number;
  assistant!: Assistant;
  sessions?: Session[];
  studentSubjects?: StudentSubject[];
  subjectAssistants?: SubjectAssistant[];
}

import { Assistant } from "@Domain/models/Assistant";
import { Session } from "@Domain/models/Session";
import { StudentSubject } from "@Domain/models/StudentSubject";
import { SubjectAssistant } from "@Domain/models/SubjectAssistant";

export class Subject {
  id!: number;
  name!: string;
  code!: string;
  academicYear!: string;
  sortOrder!: number;
  absenceThreshold!: number;
  isActive!: boolean;
  allowSelfEnrollment!: boolean;
  smer!: string;
  createdAt!: Date;
  assistant!: Assistant;
  sessions?: Session[];
  studentSubjects?: StudentSubject[];
  subjectAssistants?: SubjectAssistant[];
}

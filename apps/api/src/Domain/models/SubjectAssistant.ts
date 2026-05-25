import { Subject } from "@Domain/models/Subject";
import { Assistant } from "@Domain/models/Assistant";

export class SubjectAssistant {
  id!: number;
  subject!: Subject;
  assistant!: Assistant;
  assignedAt!: Date;
}

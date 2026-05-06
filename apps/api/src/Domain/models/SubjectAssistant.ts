import { Subject } from "./Subject";
import { Assistant } from "./Assistant";

export class SubjectAssistant {
  id!: number;
  subject!: Subject;
  assistant!: Assistant;
  assignedAt!: Date;
}

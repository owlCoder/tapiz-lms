import { Student } from "./Student";
import { Subject } from "./Subject";

export type NotificationType = "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | "INFO";

export class Notification {
  id!: number;
  student!: Student;
  subject?: Subject;
  type!: NotificationType;
  message!: string;
  isRead!: boolean;
  createdAt!: Date;
}

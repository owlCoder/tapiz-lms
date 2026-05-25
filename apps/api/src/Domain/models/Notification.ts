import { Subject } from "@Domain/models/Subject";

export type NotificationType = "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | "INFO";

export class Notification {
  id!: number;
  subject?: Subject;
  assistantId?: number | null;
  type!: NotificationType;
  message!: string;
  isRead!: boolean;  // computed from notification_reads for the requesting student
  targetStudentId?: number | null;
  createdAt!: Date;
}

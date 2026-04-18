export interface AppNotification {
  id: number;
  type: "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | "INFO";
  message: string;
  isRead: boolean;
  createdAt: string;
  subject?: { id: number; name: string; code: string };
}

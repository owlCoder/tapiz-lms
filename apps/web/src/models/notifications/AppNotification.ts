export interface AppNotification {
  id: number;
  type: "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | "INFO";
  category?: "GENERAL" | "GRADES" | "ASSIGNMENTS" | "OFFICE_HOURS" | "EXAMS";
  message: string;
  isRead: boolean;
  createdAt: string;
  subject?: { id: number; name: string; code: string };
  /** Entity metadata from the API, never an arbitrary href. */
  target?: { type: "grade" | "assignment" | "office_hour" | "exam"; id: number } | null;
}

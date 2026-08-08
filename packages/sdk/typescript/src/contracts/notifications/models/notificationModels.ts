export const NOTIFICATION_CATEGORIES = ["GENERAL", "GRADES", "ASSIGNMENTS", "OFFICE_HOURS", "EXAMS"] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export const NOTIFICATION_CHANNELS = ["IN_APP", "EMAIL"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_TARGET_TYPES = ["grade", "assignment", "office_hour", "exam"] as const;
export type NotificationTargetType = (typeof NOTIFICATION_TARGET_TYPES)[number];

/** Structured internal destination. This intentionally has no URL field. */
export interface NotificationTarget {
  type: NotificationTargetType;
  id: number;
}

export interface NotificationPreference {
  category: NotificationCategory;
  channel: NotificationChannel;
  enabled: boolean;
}

export interface NotificationPreferencesResponse {
  preferences: NotificationPreference[];
}

export interface SendNotificationPayload {
  subjectId: number;
  message: string;
  targetStudentId?: number;
  category?: NotificationCategory;
  target?: NotificationTarget | null;
}

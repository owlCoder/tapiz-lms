import { Subject } from "./Subject";

export type NotificationType = "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | "INFO";
export const notificationCategories = ["GENERAL", "GRADES", "ASSIGNMENTS", "OFFICE_HOURS", "EXAMS"] as const;
export type NotificationCategory = (typeof notificationCategories)[number];
export const notificationTargetTypes = ["grade", "assignment", "office_hour", "exam"] as const;
export type NotificationTargetType = (typeof notificationTargetTypes)[number];

/** An entity reference, never a URL. The web client maps this allow-list to an internal route. */
export interface NotificationTarget {
  type: NotificationTargetType;
  id: number;
}

export const notificationChannels = ["IN_APP", "EMAIL"] as const;
export type NotificationChannel = (typeof notificationChannels)[number];
export const notificationPreferenceRoles = ["student", "assistant"] as const;
export type NotificationPreferenceRole = (typeof notificationPreferenceRoles)[number];

export interface NotificationPreference {
  category: NotificationCategory;
  channel: NotificationChannel;
  enabled: boolean;
}

export class Notification {
  id!: number;
  subject?: Subject;
  assistantId?: number | null;
  type!: NotificationType;
  /** Defaults to GENERAL for rows created before structured notifications. */
  category!: NotificationCategory;
  message!: string;
  isRead!: boolean;  // computed from notification_reads for the requesting student
  targetStudentId?: number | null;
  /** Safe, structured navigation metadata. Arbitrary URLs are intentionally not persisted. */
  target?: NotificationTarget | null;
  createdAt!: Date;
}

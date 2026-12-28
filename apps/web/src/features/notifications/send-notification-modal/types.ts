import type { Subject } from "../../../shared/models/Subject";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import type { NotificationCategory } from "@stative/sdk/contracts";

export interface SendNotificationModalProps {
  subjectId?: number;
  subjectName?: string;
  /** Controls the SidePanel open/close (drives the slide animation). Defaults to true. */
  isOpen?: boolean;
  onClose: () => void;
}

export type RecipientMode = "all" | "single";

export interface SendNotificationModalManager {
  activeSubjects: Subject[];
  subjectId: number | null;
  mode: RecipientMode;
  message: string;
  category: NotificationCategory;
  targetId: string;
  search: string;
  selectedStudentId: number | null;
  sent: number | null;
  studentsLoading: boolean;
  sendPending: boolean;
  sendError: boolean;
  canSend: boolean;
  filteredStudents: StudentSubject[];
  enrolled: number;
  /** Who receives it, in words; empty until that is decided. */
  recipients: string;
  resolvedSubjectName: string;
  resolvedAcademicYear: string;
  setSubject: (value: number) => void;
  setMode: (value: RecipientMode) => void;
  setSearch: (value: string) => void;
  setMessage: (value: string) => void;
  setCategory: (value: NotificationCategory) => void;
  setTargetId: (value: string) => void;
  setSelectedStudentId: (value: number) => void;
  send: () => void;
}

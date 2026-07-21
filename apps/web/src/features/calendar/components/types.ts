import type { MyAttendance } from "../../../shared/models/Attendance";

export type MinimalSession = {
  id: number;
  sessionNumber: number;
  sessionType: string;
  createdAt: string | Date;
  subjectName?: string;
  assistantName?: string;
};

export type CalendarDay<TSession extends MinimalSession> = {
  date: Date;
  isCurrentMonth: boolean;
  sessions: TSession[];
  attended: boolean;
};

export type SessionCalendarProps<TSession extends MinimalSession> = {
  sessions: TSession[];
  myAttendances?: MyAttendance[];
  showAttendance?: boolean;
  loading?: boolean;
};

export type CalendarDayDetailProps<TSession extends MinimalSession> = {
  selectedDate: Date | null;
  sessions: TSession[];
  attendedSessionIds: Set<number>;
  showAttendance: boolean;
};

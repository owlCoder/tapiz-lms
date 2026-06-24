// Derived client-side model: students who never attended a single session via QR.
import type { SessionType } from "../../constants/SessionTypes";

export interface AbsenceStudent {
  id: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  smer: string;
  enrollmentYear: number;
  /** How many sessions exist for this subject */
  totalSessions: number;
  /** Sessions attended (always 0 for a true no-show, >0 for partial) */
  attendedSessions: number;
  /** Breakdown by session type  */
  byType: Record<SessionType, { total: number; attended: number }>;
}

export type AbsenceFilter = "zero" | "low" | "all";

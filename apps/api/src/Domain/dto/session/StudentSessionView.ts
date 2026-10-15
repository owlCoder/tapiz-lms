import type { SessionType } from "../../types";

/** The student-facing projection of a session: no QR token, expiry or subject. */
export interface StudentSessionView {
  id: number;
  sessionNumber: number;
  sessionType: SessionType;
  isActive: boolean;
  /** ISO timestamp — kept as a string so the projection survives a JSON cache round-trip unchanged. */
  createdAt: string;
  assistant: { id: number; firstName: string; lastName: string };
}

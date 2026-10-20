import type { Attendance } from "./attendance/Attendance";
import type { Subject } from "./Subject";
import type { Assistant } from "./Assistant";
import type { SessionType } from "../types";

export class Session {
  id!: number;
  sessionNumber!: number;
  qrToken!: string;
  qrExpiresAt!: Date;
  isActive!: boolean;
  sessionType!: SessionType;
  createdAt!: Date;
  /**
   * When the QR for this session was last opened. Null on rows written before this column existed;
   * readers fall back to `createdAt`, which for a session opened once is the same instant.
   */
  lastOpenedAt?: Date | null;
  /** Day the class was held (YYYY-MM-DD, Europe/Belgrade); one session row per held occurrence. */
  heldOn!: string;
  subject!: Subject;
  assistant!: Assistant;
  attendances?: Attendance[];
}

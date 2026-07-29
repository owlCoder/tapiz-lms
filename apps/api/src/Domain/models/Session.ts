import { Attendance } from "./Attendance";
import { Subject } from "./Subject";
import { Assistant } from "./Assistant";
import { SessionType } from "../types";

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
  subject!: Subject;
  assistant!: Assistant;
  attendances?: Attendance[];
}

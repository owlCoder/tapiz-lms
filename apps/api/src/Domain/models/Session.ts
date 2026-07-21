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
  subject!: Subject;
  assistant!: Assistant;
  attendances?: Attendance[];
}

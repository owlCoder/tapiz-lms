import { Attendance } from "./Attendance";
import { Subject } from "./Subject";
import { SessionType } from "../../Domain/types";

export class Session {
  id!: number;
  sessionNumber!: number;
  qrToken!: string;
  qrExpiresAt!: Date;
  isActive!: boolean;
  sessionType!: SessionType;
  createdAt!: Date;
  subject!: Subject;
  attendances?: Attendance[];
}

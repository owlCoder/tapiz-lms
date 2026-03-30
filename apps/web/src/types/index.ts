// Primitive / infrastructure types
export type { UserRole } from "./UserRole";
export type { ApiErrorBody, ApiAxiosError } from "./errors";
export { getErrorMessage } from "./errors";

// Domain models re-exported for convenience
export type { Student } from "../models/Student";
export type { Subject } from "../models/subjects/Subject";
export type { Session } from "../models/sessions/Session";
export type { Attendance, MyAttendance } from "../models/attendance/Attendance";
export type { AttendanceStats, AttendanceMatrixRow, AttendanceMatrix } from "../models/attendance/AttendanceStats";
export type { QRGenerateResponse } from "../models/qr/QRGenerateResponse";
export type { StudentSubject } from "../models/StudentSubject";
export type { AuthUser } from "../models/AuthUser";

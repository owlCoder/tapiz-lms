// Primitive / infrastructure types
export type { UserRole } from "./UserRole";
export type { ApiErrorBody, ApiAxiosError } from "./errors";
export { getErrorMessage } from "./errors";

// Domain models re-exported for convenience
export type { Student } from "../models/Student";
export type { Subject } from "../models/Subject";
export type { Session } from "../models/Session";
export type { Attendance, MyAttendance } from "../models/Attendance";
export type { AttendanceStats, AttendanceMatrixRow, AttendanceMatrix } from "../models/AttendanceStats";
export type { QRGenerateResponse } from "../models/QRGenerateResponse";
export type { StudentSubject } from "../models/StudentSubject";
export type { AuthUser } from "../models/AuthUser";

import type { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import type { ScannedStudent, ScanStudentResult } from "../../../Domain/dto/attendance/ScanStudentResult";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode, Ok, type Result } from "../../../shared/result";

export function invalidQr(): Result<never> {
  return ErrCode(MessageCode.INVALID_QR_CODE);
}

export function expiredQr(): Result<never> {
  return ErrCode(MessageCode.QR_CODE_EXPIRED);
}

export function notEnrolled(): Result<never> {
  return ErrCode(MessageCode.NOT_ENROLLED);
}

export function duplicateAttendance(): Result<never> {
  return ErrCode(MessageCode.ATTENDANCE_ALREADY_RECORDED);
}

export function attendanceLockedToOtherAssistant(): Result<never> {
  return ErrCode(MessageCode.ATTENDANCE_LOCKED_TO_ASSISTANT);
}

export function successScan(sessionNumber: number, recordedAt: Date): Result<ScanResult> {
  return Ok({
    message: "Prisustvo je uspešno evidentirano!",
    sessionNumber,
    recordedAt,
  });
}

export function successStudentScan(
  sessionNumber: number,
  recordedAt: Date,
  student: ScannedStudent,
): Result<ScanStudentResult> {
  return Ok({
    message: "Prisustvo je uspešno evidentirano!",
    sessionNumber,
    recordedAt,
    student,
  });
}

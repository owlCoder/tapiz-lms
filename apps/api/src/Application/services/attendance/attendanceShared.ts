import type { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Err, Ok, type Result } from "../../../shared/result";

export function invalidQr(): Result<never> {
  return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);
}

export function expiredQr(): Result<never> {
  return Err("QR kod je istekao. Zamolite asistenta da generiše novi.", StatusByCode[ErrorCode.GONE]);
}

export function notEnrolled(): Result<never> {
  return Err("Niste upisani na ovaj predmet.", StatusByCode[ErrorCode.FORBIDDEN]);
}

export function duplicateAttendance(): Result<never> {
  return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);
}

export function successScan(sessionNumber: number, recordedAt: Date): Result<ScanResult> {
  return Ok({
    message: "Prisustvo je uspešno evidentirano!",
    sessionNumber,
    recordedAt,
  });
}

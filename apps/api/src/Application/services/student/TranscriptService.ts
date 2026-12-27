import type { ISubjectEnrollmentService } from "../../../Domain/services/subject/ISubjectEnrollmentService";
import type { IStudentSheetQueryService } from "../../../Domain/services/scoresheet/IStudentSheetQueryService";
import type { IAttendanceBaseService } from "../../../Domain/services/attendance/IAttendanceCoreService";
import type { IExamService } from "../../../Domain/services/exam/IExamService";
import type { IStudentBaseService } from "../../../Domain/services/student/IStudentBaseService";
import type { TranscriptPdfClient, TranscriptPdfPayload } from "./TranscriptPdfClient";
import { Err, ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

interface TranscriptSources {
  students: Pick<IStudentBaseService, "getProfile">;
  subjects: Pick<ISubjectEnrollmentService, "getStudentSubjects">;
  sheets: Pick<IStudentSheetQueryService, "listSubjectsWithSheetsForStudent">;
  attendance: Pick<IAttendanceBaseService, "getMyAllAttendance">;
  exams: Pick<IExamService, "listMyTerms">;
  pdf: Pick<TranscriptPdfClient, "isEnabled" | "render">;
  now?: () => number;
}

/**
 * The student's certificate. Every row is read from the database here, so what ends up on paper
 * cannot be edited in the browser on its way to the PDF service.
 */
export class TranscriptService {
  constructor(private readonly sources: TranscriptSources) {}

  async buildPayload(studentId: number): Promise<Result<TranscriptPdfPayload>> {
    const [profile, subjects, sheets, attendance, terms] = await Promise.all([
      this.sources.students.getProfile(studentId),
      this.sources.subjects.getStudentSubjects(studentId),
      this.sources.sheets.listSubjectsWithSheetsForStudent(studentId),
      this.sources.attendance.getMyAllAttendance(studentId),
      this.sources.exams.listMyTerms(studentId),
    ]);
    if (!profile.ok) return Err(profile.error, profile.statusCode);
    if (!subjects.ok) return Err(subjects.error, subjects.statusCode);
    if (!sheets.ok) return Err(sheets.error, sheets.statusCode);
    if (!attendance.ok) return Err(attendance.error, attendance.statusCode);
    if (!terms.ok) return Err(terms.error, terms.statusCode);

    const now = (this.sources.now ?? Date.now)();
    const sheetCounts = new Map(sheets.value.map((entry) => [entry.subject.id, entry.sheets.length]));
    const attendanceBySubject = new Map(attendance.value.map((entry) => [entry.subjectId, entry]));
    const { firstName, lastName, indexNumber, enrollmentYear } = profile.value;

    return Ok({
      student: { name: `${firstName} ${lastName}`.trim(), indexNumber: `${indexNumber}/${enrollmentYear}` },
      subjects: subjects.value.map((subject) => {
        const registered = terms.value.filter((term) => term.subjectId === subject.id && term.isRegistered);
        const past = registered.filter((term) => new Date(term.examAt).getTime() < now).length;
        return {
          subjectName: subject.name,
          subjectCode: subject.code,
          sheetCount: sheetCounts.get(subject.id) ?? 0,
          attendedAllTime: attendanceBySubject.get(subject.id)?.attendedAllTime ?? 0,
          totalSessionsAllTime: attendanceBySubject.get(subject.id)?.totalSessionsAllTime ?? 0,
          examsRegistered: registered.length,
          // The PDF service's field name. It counts terms that have taken place, not passed exams.
          examsPassed: past,
          examsUpcoming: registered.length - past,
        };
      }),
    });
  }

  async renderPdf(studentId: number): Promise<Result<Uint8Array>> {
    if (!this.sources.pdf.isEnabled()) return ErrCode(MessageCode.TRANSCRIPT_PDF_UNAVAILABLE);
    const payload = await this.buildPayload(studentId);
    if (!payload.ok) return Err(payload.error, payload.statusCode);
    try {
      return Ok(await this.sources.pdf.render(payload.value));
    } catch {
      return ErrCode(MessageCode.TRANSCRIPT_PDF_UNAVAILABLE);
    }
  }
}

import { readPendingRoster, readSessionBufferStatus } from "../../../Infrastructure/cache/attendanceRoster";
import type { SessionBufferStatus, SessionRosterEntry } from "../../../Domain/dto/attendance/SessionRosterEntry";
import { IAttendanceBaseService } from "../../../Domain/services/attendance/IAttendanceCoreService";
import { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { ScanQRDto } from "../../../Domain/dto/attendance/ScanQRDto";
import { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import { ScanStudentQRDto } from "../../../Domain/dto/attendance/ScanStudentQRDto";
import { ScanStudentResult } from "../../../Domain/dto/attendance/ScanStudentResult";
import { StudentQrTokenResult } from "../../../Domain/dto/attendance/StudentQrTokenResult";
import { Attendance } from "../../../Domain/models/attendance/Attendance";
import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { PageQuery, PageResult } from "../../../shared/pagination";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { AttendanceAccessService } from "./AttendanceAccessService";
import { AttendanceScanService } from "./AttendanceScanService";
import { issueStudentQrToken } from "./studentQrToken";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";

export class AttendanceBaseService implements IAttendanceBaseService {
  private readonly accessService: AttendanceAccessService;
  private readonly scanService: AttendanceScanService;

  constructor(
    private attendanceBaseRepo: IAttendanceBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
    private readonly sessionRepo: ISessionBaseRepository,
    private studentRepo: IStudentBaseRepository,
    private readonly logger: ILogger,
    subjectAssistantRepo: ISubjectAssistantBaseRepository,
    subjectEnrollmentRepo: ISubjectEnrollmentRepository,
  ) {
    this.accessService = new AttendanceAccessService(subjectAssistantRepo, this.sessionRepo, this.attendanceBaseRepo);
    this.scanService = new AttendanceScanService(
      this.attendanceBaseRepo,
      enrollmentChecker,
      this.sessionRepo,
      this.studentRepo,
      logger,
      subjectAssistantRepo,
      subjectEnrollmentRepo,
    );
  }

  async scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> {
    return this.scanService.scan(studentId, dto);
  }

  async issueStudentQr(studentId: number, firstName: string, lastName: string): Promise<Result<StudentQrTokenResult>> {
    return Ok(issueStudentQrToken({ studentId, firstName, lastName }));
  }

  async scanStudent(assistantId: number, dto: ScanStudentQRDto): Promise<Result<ScanStudentResult>> {
    return this.scanService.scanStudent(assistantId, dto);
  }

  async getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>> {
    // Count teaching terms, as in the all-subject summary: parallel groups and repeat
    // realizations of the same (type, number) must not create additional absences.
    const [attendancesResult, sessionsResult] = await Promise.all([
      this.attendanceBaseRepo.findByStudentAndSubject(studentId, subjectId),
      this.sessionRepo.findStudentViewBySubject(subjectId),
    ]);
    if (!attendancesResult.ok) return attendancesResult;
    if (!sessionsResult.ok) return sessionsResult;
    // The session's current QR token stays server-side: a student who already signed in could
    // otherwise keep reading the rotating code and pass it to someone who is not in the room.
    const attendances = attendancesResult.value.map((attendance) => ({
      ...attendance,
      session: attendance.session && { ...attendance.session, qrToken: "" },
    }));
    return Ok({ attendances, totalSessions: new Set(sessionsResult.value.map(session => `${session.sessionType}:${session.sessionNumber}`)).size });
  }

  async getMyAllAttendance(studentId: number) {
    return this.attendanceBaseRepo.findAllSubjectsSummaryForStudent(studentId);
  }

  async getAllBySubjectPaged(subjectId: number, assistantId: number, query: PageQuery): Promise<Result<PageResult<Attendance>>> {
    const accessResult = await this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    const result = await this.attendanceBaseRepo.findAllBySubjectPaged(subjectId, query.page, query.limit);
    if (!result.ok) return result;
    const { rows, total } = result.value;
    return Ok({
      data: rows,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    });
  }

  async manualAdd(subjectId: number, studentId: number, sessionId: number, assistantId: number): Promise<Result<Attendance>> {
    const [accessResult, sessionResult, studentResult, enrolledResult] = await Promise.all([
      this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId),
      this.accessService.ensureSessionBelongsToSubject(sessionId, subjectId),
      this.studentRepo.findByIdFull(studentId),
      this.enrollmentChecker.isStudentEnrolled(studentId, subjectId),
    ]);
    if (!accessResult.ok) return accessResult;
    if (!sessionResult.ok) return sessionResult;
    if (!studentResult.ok) return studentResult;
    if (!enrolledResult.ok) return enrolledResult;
    if (!enrolledResult.value) return ErrCode(MessageCode.NOT_ENROLLED);
    return this.attendanceBaseRepo.saveOrSkipDuplicate(studentResult.value, sessionResult.value);
  }

  async manualBulkAdd(subjectId: number, studentIds: number[], sessionId: number, assistantId: number): Promise<Result<{ added: number[]; duplicates: number[]; invalidStudents: number[] }>> {
    const [accessResult, sessionResult] = await Promise.all([
      this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId),
      this.accessService.ensureSessionBelongsToSubject(sessionId, subjectId),
    ]);
    if (!accessResult.ok) return accessResult;
    if (!sessionResult.ok) return sessionResult;

    const enrollmentChecks = await mapWithConcurrency(studentIds, 5, async (studentId) => {
      const enrolledResult = await this.enrollmentChecker.isStudentEnrolled(studentId, subjectId);
      return { studentId, enrolled: enrolledResult.ok && enrolledResult.value };
    });
    const invalidStudents = enrollmentChecks.filter((c) => !c.enrolled).map((c) => c.studentId);
    const validStudentIds = enrollmentChecks.filter((c) => c.enrolled).map((c) => c.studentId);

    const result = await this.attendanceBaseRepo.saveBulk(validStudentIds, sessionId);
    if (!result.ok) return result;
    return Ok({ ...result.value, invalidStudents });
  }

  async manualDelete(attendanceId: number, subjectId: number, assistantId: number): Promise<Result<void>> {
    const accessResult = await this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    const attendanceResult = await this.accessService.ensureAttendanceBelongsToSubject(attendanceId, subjectId);
    if (!attendanceResult.ok) return attendanceResult;
    return this.attendanceBaseRepo.deleteById(attendanceId);
  }

  async getSessionRoster(sessionId: number, assistantId: number): Promise<Result<SessionRosterEntry[]>> {
    const session = await this.sessionRepo.findById(sessionId);
    if (!session.ok) return session;
    if (!session.value?.subject?.id) return ErrCode(MessageCode.SLOT_NOT_FOUND);
    const access = await this.accessService.ensureAssistantSubjectAccess(assistantId, session.value.subject.id);
    if (!access.ok) return access;
    try {
      // Snapshot pending first: flush commits before removing pending keys. A concurrent flush
      // therefore cannot make a recorded student disappear between the cache and DB reads.
      const pending = await readPendingRoster(sessionId);
      return this.attendanceBaseRepo.findSessionRoster(sessionId, pending);
    } catch (error) {
      this.logger.warn("Live attendance roster unavailable", { sessionId, error });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }

  async getSessionBuffer(sessionId: number, assistantId: number): Promise<Result<SessionBufferStatus>> {
    const session = await this.sessionRepo.findById(sessionId);
    if (!session.ok) return session;
    if (!session.value?.subject?.id) return ErrCode(MessageCode.SLOT_NOT_FOUND);
    const access = await this.accessService.ensureAssistantSubjectAccess(assistantId, session.value.subject.id);
    if (!access.ok) return access;
    return Ok(await readSessionBufferStatus(sessionId));
  }

  async getBySession(sessionId: number, assistantId: number): Promise<Result<Attendance[]>> {
    const session = await this.sessionRepo.findById(sessionId);
    if (!session.ok) return session;
    if (!session.value?.subject?.id) return ErrCode(MessageCode.SLOT_NOT_FOUND);
    const access = await this.accessService.ensureAssistantSubjectAccess(assistantId, session.value.subject.id);
    if (!access.ok) return access;
    return this.attendanceBaseRepo.findBySession(sessionId);
  }

}

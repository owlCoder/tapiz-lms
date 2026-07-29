import { randomBytes } from "crypto";
import { ISubjectEnrollmentService } from "../../../Domain/services/subject/ISubjectEnrollmentService";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { Subject } from "../../../Domain/models/Subject";
import { StudentSubject } from "../../../Domain/models/StudentSubject";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, resultErrorMessage, ErrCode } from "../../../shared/result";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Student } from "../../../Domain/models/Student";
import { StudentAvailabilityFiltersDto } from "../../../Domain/dto/subject/StudentAvailabilityFiltersDto";
import { addEnrolledStudent, removeEnrolledStudent } from "../../../Infrastructure/cache/scanCache";
import { getOrSet, invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";

const ENROLLED_SUBJECTS_TTL = 120;
const enrolledSubjectsKey = (studentId: number) => cacheKey("subjects", "student", studentId);

const ENROLL_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid confusion
const ENROLL_CODE_LENGTH = 7;

function generateEnrollCode(): string {
  const bytes = randomBytes(ENROLL_CODE_LENGTH);
  let code = "";
  for (let i = 0; i < ENROLL_CODE_LENGTH; i++) code += ENROLL_CODE_ALPHABET[bytes[i] % ENROLL_CODE_ALPHABET.length];
  return code;
}

export class SubjectEnrollmentService implements ISubjectEnrollmentService {
  constructor(
    private readonly subjectBaseRepo: ISubjectBaseRepository,
    private readonly subjectEnrollmentRepo: ISubjectEnrollmentRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly studentRepo: IStudentBaseRepository,
  ) {}

  async getStudentSubjects(studentId: number): Promise<Result<Subject[]>> {
    const data = await getOrSet(
      enrolledSubjectsKey(studentId),
      ENROLLED_SUBJECTS_TTL,
      () => this.subjectEnrollmentRepo.findStudentSubjects(studentId).then((r) => { if (!r.ok) throw new Error(resultErrorMessage(r.error)); return r.value; }),
    ).catch(() => null);
    if (data) return Ok(data);
    return this.subjectEnrollmentRepo.findStudentSubjects(studentId);
  }

  /**
   * Confirms the assistant teaches this subject before its roster is read.
   *
   * The mutating methods below have always checked this; the read paths did not, so a valid
   * assistant token plus another faculty's `subjectId` returned that subject's students. Same
   * check, same error, applied to reads.
   */
  private async assertAccess(assistantId: number, subjectId: number): Promise<Result<void>> {
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return Ok(undefined);
  }

  async getSubjectStudents(assistantId: number, subjectId: number): Promise<Result<StudentSubject[]>> {
    const access = await this.assertAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return this.subjectEnrollmentRepo.findSubjectStudents(subjectId);
  }

  async getSubjectStudentsPaged(assistantId: number, subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<StudentSubject>>> {
    const access = await this.assertAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return this.subjectEnrollmentRepo.findSubjectStudentsPaged(subjectId, query, filters);
  }

  async getAvailableStudents(assistantId: number, subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<Student>>> {
    const access = await this.assertAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return this.subjectEnrollmentRepo.findAvailableStudentsPaged(subjectId, query, filters);
  }

  async enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!accessResult.ok || !accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    const enrollResult = await this.subjectEnrollmentRepo.enrollStudent(studentId, subjectId);
    if (!enrollResult.ok) return enrollResult;
    addEnrolledStudent(studentId, subjectId).catch(() => {});
    invalidate(enrolledSubjectsKey(studentId)).catch(() => {});
    return Ok(undefined);
  }

  async enrollStudentsBulk(assistantId: number, subjectId: number, studentIds: number[]): Promise<Result<{ enrolled: number[]; duplicates: number[] }>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!accessResult.ok || !accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    const result = await this.subjectEnrollmentRepo.enrollStudentsBulk(studentIds, subjectId);
    if (!result.ok) return result;
    await mapWithConcurrency(result.value.enrolled, 10, id => Promise.all([
      addEnrolledStudent(id, subjectId).catch(() => {}),
      invalidate(enrolledSubjectsKey(id)).catch(() => {}),
    ]));
    return result;
  }

  async unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!accessResult.ok || !accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    const result = await this.subjectEnrollmentRepo.unenrollStudent(studentId, subjectId);
    if (!result.ok) return result;
    removeEnrolledStudent(studentId, subjectId).catch(() => {});
    invalidate(enrolledSubjectsKey(studentId)).catch(() => {});
    return Ok(undefined);
  }

  async getBrowsableSubjects(studentId: number): Promise<Result<Subject[]>> {
    const studentResult = await this.studentRepo.findById(studentId);
    if (!studentResult.ok) return studentResult;
    const student = studentResult.value;
    return this.subjectEnrollmentRepo.findBrowsableSubjects(studentId, student.smer, student.facultyId ?? undefined);
  }

  async selfEnrollStudent(studentId: number, subjectId: number): Promise<Result<void>> {
    const [studentResult, subjectResult] = await Promise.all([
      this.studentRepo.findById(studentId),
      this.subjectBaseRepo.findById(subjectId),
    ]);
    if (!studentResult.ok) return studentResult;
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!subjectResult.value.isActive) return ErrCode(MessageCode.SUBJECT_NOT_ACTIVE);
    if (!subjectResult.value.allowSelfEnrollment) return ErrCode(MessageCode.SELF_ENROLL_NOT_ALLOWED);

    const student = studentResult.value;
    const subject = subjectResult.value;
    if (student.facultyId != null) {
      const subjectAssistantFacultyId = subject.assistant?.facultyId ?? null;
      if (subjectAssistantFacultyId != null && subjectAssistantFacultyId !== student.facultyId) {
        return ErrCode(MessageCode.CANNOT_ENROLL_OTHER_FACULTY);
      }
    }

    const enrollResult = await this.subjectEnrollmentRepo.enrollStudent(studentId, subjectId);
    if (!enrollResult.ok) return enrollResult;
    addEnrolledStudent(studentId, subjectId).catch(() => {});
    invalidate(enrolledSubjectsKey(studentId)).catch(() => {});
    return Ok(undefined);
  }

  async selfUnenrollStudent(studentId: number, subjectId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectBaseRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!subjectResult.value.allowSelfEnrollment) return ErrCode(MessageCode.SELF_UNENROLL_NOT_ALLOWED);
    const result = await this.subjectEnrollmentRepo.unenrollStudent(studentId, subjectId);
    if (!result.ok) return result;
    removeEnrolledStudent(studentId, subjectId).catch(() => {});
    invalidate(enrolledSubjectsKey(studentId)).catch(() => {});
    return Ok(undefined);
  }

  async enrollByCode(studentId: number, code: string): Promise<Result<Subject>> {
    const [subjectResult, studentResult] = await Promise.all([
      this.subjectBaseRepo.findByEnrollCode(code.trim().toUpperCase()),
      this.studentRepo.findById(studentId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.INVALID_ENROLL_CODE);
    const subject = subjectResult.value;
    if (!subject.isActive) return ErrCode(MessageCode.SUBJECT_NOT_ACTIVE);

    // A code alone must not cross institutions. Codes are 7 characters and are handed out in
    // class, so they travel; without this check a code that reaches anyone with an account
    // enrolls them, and enrolled students appear on the subject's roster and scoresheet.
    //
    // A subject has no faculty column, so the owning assistant's faculty places it. When either
    // side has no faculty the pairing cannot be established and enrollment is refused rather
    // than assumed safe.
    if (!studentResult.ok) return studentResult;
    const studentFacultyId = studentResult.value?.facultyId ?? null;
    const subjectFacultyId = subject.assistant?.facultyId ?? null;
    if (
      studentFacultyId === null
      || subjectFacultyId === null
      || studentFacultyId !== subjectFacultyId
    ) {
      // Reported as an unknown code, not as "denied": a distinct 403 would confirm that a code
      // is real, turning the error into an oracle for guessing other faculties' codes.
      return ErrCode(MessageCode.INVALID_ENROLL_CODE);
    }

    const enrollResult = await this.subjectEnrollmentRepo.enrollStudent(studentId, subject.id);
    if (!enrollResult.ok) return enrollResult;
    addEnrolledStudent(studentId, subject.id).catch(() => {});
    invalidate(enrolledSubjectsKey(studentId)).catch(() => {});
    return Ok(subject);
  }

  async regenerateEnrollCode(assistantId: number, subjectId: number): Promise<Result<string>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!accessResult.ok || !accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    const code = generateEnrollCode();
    const result = await this.subjectBaseRepo.setEnrollCode(subjectId, code);
    if (!result.ok) return result;
    return Ok(code);
  }
}

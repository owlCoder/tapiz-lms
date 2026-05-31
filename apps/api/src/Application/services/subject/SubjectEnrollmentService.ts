import { ISubjectEnrollmentService } from "../../../Domain/services/subject/ISubjectEnrollmentService";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { Subject } from "../../../Domain/models/Subject";
import { StudentSubject } from "../../../Domain/models/StudentSubject";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Err, Ok } from "../../../shared/result";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Student } from "../../../Domain/models/Student";
import { StudentAvailabilityFiltersDto } from "../../../Domain/dto/subject/StudentAvailabilityFiltersDto";
import { addEnrolledStudent, removeEnrolledStudent } from "../../../Infrastructure/cache/scanCache";
import { getOrSet, invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";

const ENROLLED_SUBJECTS_TTL = 120;
const enrolledSubjectsKey = (studentId: number) => cacheKey("subjects", "student", studentId);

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
      () => this.subjectEnrollmentRepo.findStudentSubjects(studentId).then((r) => { if (!r.ok) throw new Error(r.error); return r.value; }),
    ).catch(() => null);
    if (data) return Ok(data);
    return this.subjectEnrollmentRepo.findStudentSubjects(studentId);
  }

  async getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> {
    return this.subjectEnrollmentRepo.findSubjectStudents(subjectId);
  }

  async getAvailableStudents(subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<Student>>> {
    return this.subjectEnrollmentRepo.findAvailableStudentsPaged(subjectId, query, filters);
  }

  async enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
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
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    const result = await this.subjectEnrollmentRepo.enrollStudentsBulk(studentIds, subjectId);
    if (!result.ok) return result;
    await Promise.all(result.value.enrolled.map(id => Promise.all([
      addEnrolledStudent(id, subjectId).catch(() => {}),
      invalidate(enrolledSubjectsKey(id)).catch(() => {}),
    ])));
    return result;
  }

  async unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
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
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!subjectResult.value.isActive) return Err("Predmet nije aktivan", StatusByCode[ErrorCode.VALIDATION]);
    if (!subjectResult.value.allowSelfEnrollment) return Err("Samostalni upis nije dozvoljen za ovaj predmet", StatusByCode[ErrorCode.FORBIDDEN]);

    const student = studentResult.value;
    const subject = subjectResult.value;
    if (student.facultyId != null) {
      const subjectAssistantFacultyId = subject.assistant?.facultyId ?? null;
      if (subjectAssistantFacultyId != null && subjectAssistantFacultyId !== student.facultyId) {
        return Err("Ne možete se upisati na predmete drugog fakulteta", StatusByCode[ErrorCode.FORBIDDEN]);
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
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!subjectResult.value.allowSelfEnrollment) return Err("Samostalni ispis nije dozvoljen za ovaj predmet", StatusByCode[ErrorCode.FORBIDDEN]);
    const result = await this.subjectEnrollmentRepo.unenrollStudent(studentId, subjectId);
    if (!result.ok) return result;
    removeEnrolledStudent(studentId, subjectId).catch(() => {});
    invalidate(enrolledSubjectsKey(studentId)).catch(() => {});
    return Ok(undefined);
  }
}

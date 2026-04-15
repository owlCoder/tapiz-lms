import { ISubjectEnrollmentService } from "../../../Domain/services/subject/ISubjectEnrollmentService";
import { ISubjectRepository } from "../../../Domain/repositories/ISubjectRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { Subject } from "../../../Domain/models/Subject";
import { StudentSubject } from "../../../Domain/models/StudentSubject";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Err, Ok } from "../../../core/Result";

export class SubjectEnrollmentService implements ISubjectEnrollmentService {
  constructor(
    private readonly subjectRepo: ISubjectRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async getStudentSubjects(studentId: number): Promise<Result<Subject[]>> {
    return this.subjectRepo.findStudentSubjects(studentId);
  }

  async getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> {
    return this.subjectRepo.findSubjectStudents(subjectId);
  }

  async enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    const enrollResult = await this.subjectRepo.enrollStudent(studentId, subjectId);
    if (!enrollResult.ok) return enrollResult;
    return Ok(undefined);
  }

  async unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.subjectRepo.unenrollStudent(studentId, subjectId);
  }
}
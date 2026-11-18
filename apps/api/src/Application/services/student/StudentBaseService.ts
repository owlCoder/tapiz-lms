import type { IStudentBaseService } from "../../../Domain/services/student/IStudentBaseService";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Student } from "../../../Domain/models/Student";
import { Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { PageQuery, PageResult } from "../../../shared/pagination";

export class StudentBaseService implements IStudentBaseService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) { }

  async getAllStudents(): Promise<Result<Student[]>> { return this.studentRepo.findAll(); }

  async getPendingStudents(facultyId: number): Promise<Result<Student[]>> {
    return this.studentRepo.findPendingByFaculty(facultyId);
  }

  async getFilterOptions(facultyId: number) {
    return this.studentRepo.findFilterOptions(facultyId);
  }

  async getAllStudentsPaged(query: PageQuery, search: string | undefined, smer: string | undefined, enrollmentYear: number | undefined, sortField: string | undefined, sortDir: "asc" | "desc" | undefined, facultyId: number): Promise<Result<PageResult<Student>>> {
    // The repository treats a missing faculty as "no filter"; a faculty-scoped listing must never reach it without one.
    if (!(facultyId > 0)) return ErrCode(MessageCode.NO_FACULTY_ASSIGNED);
    return this.studentRepo.findAllPaged(query, search, smer, enrollmentYear, sortField, sortDir, undefined, facultyId);
  }

  async getProfile(studentId: number): Promise<Result<Student>> { return this.studentRepo.findById(studentId); }

  async updateStudent(id: number, data: Partial<Student>, facultyId: number, assistantId: number): Promise<Result<Student>> {
    const found = await this.studentRepo.findByIdFull(id);
    if (!found.ok) return found;
    if (found.value.facultyId !== facultyId) {
      // Collaborators can work on students enrolled in their assigned subjects, even
      // when their personal faculty differs from the subject owner's faculty.
      // Never grant cross-faculty access solely from a student ID in the request.
      const access = await this.subjectAssistantRepo.isAssistantOfStudent(assistantId, id);
      if (!access.ok) return access;
      if (!access.value) return ErrCode(MessageCode.STUDENT_NOT_IN_FACULTY);
    }
    const allowed: (keyof Student)[] = ["firstName", "lastName", "email", "smer", "indexNumber", "enrollmentYear", "isActive", "grupa"];
    const updated = Object.assign(found.value, Object.fromEntries(
      Object.entries(data).filter(([k]) => allowed.includes(k as keyof Student))
    ));
    return this.studentRepo.update(updated);
  }

  // Deletion is restricted to still-pending accounts (spam/bot registrations that were
  // never approved) — an already-approved student must be deactivated instead, not deleted.
  async deleteStudent(id: number, facultyId: number): Promise<Result<void>> {
    const found = await this.studentRepo.findByIdFull(id);
    if (!found.ok) return found;
    if (found.value.facultyId !== facultyId) return ErrCode(MessageCode.STUDENT_NOT_IN_FACULTY);
    if (found.value.isApproved) return ErrCode(MessageCode.STUDENT_NOT_PENDING);
    return this.studentRepo.deleteStudent(id);
  }
}

import type { IStudentBaseService } from "../../../Domain/services/student/IStudentBaseService";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { Student } from "../../../Domain/models/Student";
import { Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { PageQuery, PageResult } from "../../../shared/pagination";

export class StudentBaseService implements IStudentBaseService {
  constructor(private readonly studentRepo: IStudentBaseRepository) { }

  async getAllStudents(): Promise<Result<Student[]>> { return this.studentRepo.findAll(); }

  async getPendingStudents(facultyId: number): Promise<Result<Student[]>> {
    return this.studentRepo.findPendingByFaculty(facultyId);
  }

  async getFilterOptions(facultyId: number) {
    return this.studentRepo.findFilterOptions(facultyId);
  }

  async getAllStudentsPaged(query: PageQuery, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc", facultyId?: number | null): Promise<Result<PageResult<Student>>> {
    return this.studentRepo.findAllPaged(query, search, smer, enrollmentYear, sortField, sortDir, undefined, facultyId ?? undefined);
  }

  async getProfile(studentId: number): Promise<Result<Student>> { return this.studentRepo.findById(studentId); }

  async updateStudent(id: number, data: Partial<Student>, facultyId: number): Promise<Result<Student>> {
    const found = await this.studentRepo.findByIdFull(id);
    if (!found.ok) return found;
    if (found.value.facultyId !== facultyId) return ErrCode(MessageCode.STUDENT_NOT_IN_FACULTY);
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

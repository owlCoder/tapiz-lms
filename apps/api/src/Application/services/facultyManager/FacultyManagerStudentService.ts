import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { Student } from "../../../Domain/models/Student";
import type { Result } from "../../../shared/result";
import { ensureFacultyStudent } from "./facultyManagerShared";

export class FacultyManagerStudentService {
  constructor(private readonly studentRepo: IStudentBaseRepository) {}

  async getStudents(facultyId: number): Promise<Result<Student[]>> {
    return this.studentRepo.findByFaculty(facultyId);
  }

  async getStudentById(id: number, facultyId: number): Promise<Result<Student>> {
    const student = await ensureFacultyStudent(
      this.studentRepo,
      id,
      facultyId,
      "Student ne pripada vašem fakultetu",
    );
    if (!student.ok) return student;
    return student;
  }

  async getPendingStudents(facultyId: number): Promise<Result<Student[]>> {
    return this.studentRepo.findPendingByFaculty(facultyId);
  }

  async activateStudent(id: number, facultyId: number, isActive: boolean): Promise<Result<void>> {
    const student = await ensureFacultyStudent(
      this.studentRepo,
      id,
      facultyId,
      "Student ne pripada vašem fakultetu",
    );
    if (!student.ok) return student;
    return this.studentRepo.setActive(id, isActive);
  }

  async approveStudent(id: number, facultyId: number): Promise<Result<void>> {
    const student = await ensureFacultyStudent(
      this.studentRepo,
      id,
      facultyId,
      "Student ne pripada vašem fakultetu",
    );
    if (!student.ok) return student;
    return this.studentRepo.setApproved(id, true);
  }
}

import type { IStudentService } from "../../Domain/services/IStudentService";
import type { IStudentRepository } from "../../Domain/repositories/IStudentRepository";
import type { Student } from "../../Domain/models/Student";
import { Result } from "../../core/Result";

export class StudentService implements IStudentService {
  constructor(private readonly studentRepo: IStudentRepository) {}

  async getAllStudents(): Promise<Result<Student[]>> { return this.studentRepo.findAll(); }
  async getProfile(studentId: number): Promise<Result<Student>> { return this.studentRepo.findById(studentId); }

  async updateStudent(id: number, data: Partial<Student>): Promise<Result<Student>> {
    const found = await this.studentRepo.findByIdFull(id);
    if (!found.ok) return found;
    const allowed: (keyof Student)[] = ["firstName", "lastName", "email", "smer", "indexNumber", "enrollmentYear", "isActive"];
    const updated = Object.assign(found.value, Object.fromEntries(
      Object.entries(data).filter(([k]) => allowed.includes(k as keyof Student))
    ));
    return this.studentRepo.update(updated);
  }
}

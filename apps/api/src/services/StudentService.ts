import type { IStudentService } from "../Domain/services/IStudentService";
import type { IStudentRepository } from "../Domain/repositories/IStudentRepository";
import type { Student } from "../entities/Student";
import { Result } from "../core/Result";

export class StudentService implements IStudentService {
  constructor(private readonly studentRepo: IStudentRepository) {}

  async getAllStudents(): Promise<Result<Student[]>> {
    return this.studentRepo.findAll();
  }

  async getProfile(studentId: number): Promise<Result<Student>> {
    return this.studentRepo.findById(studentId);
  }
}

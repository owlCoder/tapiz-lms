import { IStudentService } from "../../Domain/services/facades/IStudentService";
import { IStudentBaseService } from "../../Domain/services/student/IStudentBaseService";
import { Result } from "../../core/Result";
import { Student } from "../../Domain/models/Student";

export class StudentServiceFacade implements IStudentService {
  constructor(private readonly baseService: IStudentBaseService) {}

  getAllStudents(): Promise<Result<Student[]>> {
    return this.baseService.getAllStudents();
  }

  getProfile(studentId: number): Promise<Result<Student>> {
    return this.baseService.getProfile(studentId);
  }

  updateStudent(id: number, data: Partial<Student>): Promise<Result<Student>> {
    return this.baseService.updateStudent(id, data);
  }
}
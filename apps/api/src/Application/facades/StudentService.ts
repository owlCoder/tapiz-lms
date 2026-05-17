import { IStudentService } from "../../Domain/services/facades/IStudentService";
import { IStudentBaseService } from "../../Domain/services/student/IStudentBaseService";
import { Result } from "../../shared/result";
import { Student } from "../../Domain/models/Student";
import { PageQuery, PageResult } from "../../shared/pagination";

export class StudentServiceFacade implements IStudentService {
  constructor(private readonly baseService: IStudentBaseService) {}

  getAllStudents(): Promise<Result<Student[]>> {
    return this.baseService.getAllStudents();
  }

  getAllStudentsPaged(query: PageQuery, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc"): Promise<Result<PageResult<Student>>> {
    return this.baseService.getAllStudentsPaged(query, search, smer, enrollmentYear, sortField, sortDir);
  }

  getProfile(studentId: number): Promise<Result<Student>> {
    return this.baseService.getProfile(studentId);
  }

  updateStudent(id: number, data: Partial<Student>): Promise<Result<Student>> {
    return this.baseService.updateStudent(id, data);
  }
}
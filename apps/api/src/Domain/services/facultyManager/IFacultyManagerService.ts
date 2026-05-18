import type { Result } from "../../../shared/result";
import type { Assistant } from "../../models/Assistant";
import type { Department } from "../../models/Department";
import type { Chair } from "../../models/Chair";

export interface IFacultyManagerService {
  getProfile(managerId: number): Promise<Result<any>>;

  getDepartments(facultyId: number): Promise<Result<Department[]>>;
  createDepartment(facultyId: number, name: string, shortName?: string): Promise<Result<Department>>;
  updateDepartment(id: number, facultyId: number, data: { name?: string; shortName?: string }): Promise<Result<Department>>;
  deleteDepartment(id: number, facultyId: number): Promise<Result<void>>;

  getChairs(departmentId: number, facultyId: number): Promise<Result<Chair[]>>;
  createChair(departmentId: number, facultyId: number, name: string, shortName?: string): Promise<Result<Chair>>;
  updateChair(id: number, facultyId: number, data: { name?: string; shortName?: string }): Promise<Result<Chair>>;
  deleteChair(id: number, facultyId: number): Promise<Result<void>>;

  getAssistants(facultyId: number): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>>;
  getAssistantById(id: number, facultyId: number): Promise<Result<Assistant>>;
  createAssistant(facultyId: number, data: { firstName: string; lastName: string; email: string; departmentId?: number | null; chairId?: number | null; password: string }): Promise<Result<Assistant>>;
  updateAssistant(id: number, facultyId: number, data: Partial<Pick<Assistant, "firstName" | "lastName" | "email" | "departmentId" | "chairId">>): Promise<Result<void>>;
  activateAssistant(id: number, facultyId: number, isActive: boolean): Promise<Result<void>>;

  getStudents(facultyId: number): Promise<Result<any>>;
  getStudentById(id: number, facultyId: number): Promise<Result<any>>;
  activateStudent(id: number, facultyId: number, isActive: boolean): Promise<Result<void>>;
}

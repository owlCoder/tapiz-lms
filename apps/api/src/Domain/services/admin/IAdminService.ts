import type { Result } from "../../../shared/result";
import type { FacultyManager } from "../../models/FacultyManager";
import type { Assistant } from "../../models/Assistant";
import type { Student } from "../../models/Student";
import type { PageQuery, PageResult } from "../../../shared/pagination";

export interface IAdminService {
  getAllFacultyManagers(): Promise<Result<FacultyManager[]>>;
  getFacultyManagersByFaculty(facultyId: number): Promise<Result<FacultyManager[]>>;
  createFacultyManager(data: {
    facultyId: number;
    email: string;
    firstName: string;
    lastName: string;
    password: string;
  }): Promise<Result<FacultyManager>>;
  updateFacultyManager(id: number, data: Partial<Pick<FacultyManager, "firstName" | "lastName" | "email" | "isActive">>): Promise<Result<void>>;
  deleteFacultyManager(id: number): Promise<Result<void>>;

  getAllAssistantsPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number): Promise<Result<PageResult<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "plan" | "facultyId" | "universityId">>>>;
  getAssistantById(id: number): Promise<Result<Assistant>>;
  updateAssistantPlan(id: number, plan: string, planExpiresAt: Date | null): Promise<Result<void>>;
  updateAssistantInstitution(id: number, data: { universityId: number | null; facultyId: number | null; departmentId: number | null; chairId: number | null }): Promise<Result<void>>;
  activateAssistant(id: number, isActive: boolean): Promise<Result<void>>;

  getAllStudentsPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number, smer?: string): Promise<Result<PageResult<Student>>>;
  activateStudent(id: number, isActive: boolean): Promise<Result<void>>;
  updateStudentFaculty(id: number, universityId: number | null, facultyId: number | null): Promise<Result<void>>;
}

import type { Result } from "../../../shared/result";
import type { FacultyManager } from "../../models/FacultyManager";
import type { Assistant } from "../../models/Assistant";
import type { Student } from "../../models/Student";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { CreateFacultyManagerDto } from "../../dto/admin/CreateFacultyManagerDto";
import type { InstitutionLinkDto } from "../../dto/common/InstitutionLinkDto";

export interface IAdminService {
  getAllFacultyManagers(): Promise<Result<FacultyManager[]>>;
  getFacultyManagersByFaculty(facultyId: number): Promise<Result<FacultyManager[]>>;
  createFacultyManager(data: CreateFacultyManagerDto): Promise<Result<FacultyManager>>;
  updateFacultyManager(id: number, data: Partial<Pick<FacultyManager, "firstName" | "lastName" | "email" | "isActive">>): Promise<Result<void>>;
  resetFacultyManagerPassword(id: number): Promise<Result<{ temporaryPassword: string }>>;
  deleteFacultyManager(id: number): Promise<Result<void>>;

  getAllAssistantsPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number): Promise<Result<PageResult<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "facultyId" | "universityId">>>>;
  getAssistantById(id: number): Promise<Result<Assistant>>;
  updateAssistantInstitution(id: number, data: InstitutionLinkDto): Promise<Result<void>>;
  activateAssistant(id: number, isActive: boolean): Promise<Result<void>>;

  getAllStudentsPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number, smer?: string): Promise<Result<PageResult<Student>>>;
  activateStudent(id: number, isActive: boolean): Promise<Result<void>>;
  updateStudentFaculty(id: number, universityId: number | null, facultyId: number | null): Promise<Result<void>>;
}

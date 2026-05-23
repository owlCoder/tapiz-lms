import type { Result } from "../../../shared/result";
import type { University } from "../../models/University";
import type { Faculty } from "../../models/Faculty";
import type { Department } from "../../models/Department";
import type { Chair } from "../../models/Chair";

export interface IInstitutionService {
  getAllUniversities(): Promise<Result<University[]>>;
  getUniversityById(id: number): Promise<Result<University | null>>;
  createUniversity(data: Omit<University, "id" | "createdAt">): Promise<Result<University>>;
  updateUniversity(id: number, data: Partial<Omit<University, "id" | "createdAt">>): Promise<Result<University>>;
  deleteUniversity(id: number): Promise<Result<void>>;
  setUniversityLicense(id: number, plan: University["plan"], licenseActive: boolean, licenseExpiresAt: Date | null): Promise<Result<University>>;

  getFacultiesByUniversity(universityId: number): Promise<Result<Faculty[]>>;
  getFacultyById(id: number): Promise<Result<Faculty | null>>;
  createFaculty(data: Omit<Faculty, "id" | "createdAt">): Promise<Result<Faculty>>;
  updateFaculty(id: number, data: Partial<Omit<Faculty, "id" | "createdAt">>): Promise<Result<Faculty>>;
  deleteFaculty(id: number): Promise<Result<void>>;
  setFacultyLicense(id: number, plan: Faculty["plan"], licenseActive: boolean, licenseExpiresAt: Date | null): Promise<Result<Faculty>>;
  uploadFacultyLogo(id: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<Faculty>>;
  deleteFacultyLogo(id: number): Promise<Result<Faculty>>;

  getDepartmentsByFaculty(facultyId: number): Promise<Result<Department[]>>;
  createDepartment(data: Omit<Department, "id" | "createdAt">): Promise<Result<Department>>;
  updateDepartment(id: number, data: Partial<Omit<Department, "id" | "createdAt">>): Promise<Result<Department>>;
  deleteDepartment(id: number): Promise<Result<void>>;

  getChairsByDepartment(departmentId: number): Promise<Result<Chair[]>>;
  createChair(data: Omit<Chair, "id" | "createdAt">): Promise<Result<Chair>>;
  updateChair(id: number, data: Partial<Omit<Chair, "id" | "createdAt">>): Promise<Result<Chair>>;
  deleteChair(id: number): Promise<Result<void>>;
}

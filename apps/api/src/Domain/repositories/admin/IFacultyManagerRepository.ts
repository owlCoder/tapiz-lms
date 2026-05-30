import type { Result } from "../../../shared/result";
import type { FacultyManager } from "../../models/FacultyManager";

export interface IFacultyManagerRepository {
  findByEmail(email: string): Promise<Result<FacultyManager | null>>;
  findById(id: number): Promise<Result<FacultyManager | null>>;
  findByFaculty(facultyId: number): Promise<Result<FacultyManager[]>>;
  findAll(): Promise<Result<FacultyManager[]>>;
  create(data: Omit<FacultyManager, "id" | "createdAt" | "lastLoginAt" | "totpSecret" | "totpRecoveryCodes">): Promise<Result<FacultyManager>>;
  update(id: number, data: Partial<Pick<FacultyManager, "firstName" | "lastName" | "email" | "isActive">>): Promise<Result<void>>;
  updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>>;
  updateTotp(id: number, totpSecret: string, totpRecoveryCodes: string): Promise<Result<void>>;
  updatePassword(id: number, passwordHash: string): Promise<Result<void>>;
  delete(id: number): Promise<Result<void>>;
}

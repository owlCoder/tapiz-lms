import { Result } from "../../../shared/result";
import { Assistant } from "../../models/Assistant";
import { AssistantProfileDto } from "../../dto/common/AssistantProfileDto";
import { PageQuery, PageResult } from "../../../shared/pagination";

export interface IAssistantRepository {
  findByEmail(email: string): Promise<Result<Assistant | null>>;
  findById(id: number): Promise<Result<Assistant>>;
  findAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>>;
  findAllPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number): Promise<Result<PageResult<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "plan" | "facultyId" | "universityId">>>>;
  save(assistant: Partial<Assistant>): Promise<Result<Assistant>>;
  update(assistant: Assistant): Promise<Result<Assistant>>;
  updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>>;
  updateTwoFactor(id: number, enabled: boolean): Promise<Result<void>>;
  deactivate(id: number): Promise<Result<void>>;
  getProfile(id: number): Promise<Result<AssistantProfileDto | null>>;
  updateInstitution(id: number, data: { universityId: number | null; facultyId: number | null; departmentId: number | null; chairId: number | null }): Promise<Result<void>>;
  findByFaculty(facultyId: number): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>>;
}

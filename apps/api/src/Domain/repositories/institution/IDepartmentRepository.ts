import type { Result } from "../../../shared/result";
import type { Department } from "../../models/Department";

export interface IDepartmentRepository {
  findByFaculty(facultyId: number): Promise<Result<Department[]>>;
  findById(id: number): Promise<Result<Department | null>>;
  create(data: Omit<Department, "id" | "createdAt">): Promise<Result<Department>>;
  update(id: number, data: Partial<Omit<Department, "id" | "createdAt">>): Promise<Result<Department>>;
  delete(id: number): Promise<Result<void>>;
}

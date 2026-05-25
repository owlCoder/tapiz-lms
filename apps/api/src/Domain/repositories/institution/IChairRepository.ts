import type { Result } from "../../../shared/result";
import type { Chair } from "../../models/Chair";

export interface IChairRepository {
  findByDepartment(departmentId: number): Promise<Result<Chair[]>>;
  findById(id: number): Promise<Result<Chair | null>>;
  create(data: Omit<Chair, "id" | "createdAt">): Promise<Result<Chair>>;
  update(id: number, data: Partial<Omit<Chair, "id" | "createdAt">>): Promise<Result<Chair>>;
  delete(id: number): Promise<Result<void>>;
}

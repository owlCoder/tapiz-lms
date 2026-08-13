import type { Result } from "../../../../shared/result";
import type { PracticalActivity } from "../../../models/attendance/PracticalActivity";
import type {
  CreatePracticalActivityDto,
  UpdatePracticalActivityDto,
} from "../../../dto/knowledge/PracticalActivityDto";

export interface IPracticalActivityWriteRepository {
  create(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>>;
  update(id: number, assistantId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
}

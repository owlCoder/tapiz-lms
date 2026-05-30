import type { Result } from "../../../../shared/result";
import type {
  PracticalActivitySummaryDto,
  PracticalActivityDetailDto,
} from "../../../dto/knowledge/PracticalActivityDto";

export interface IPracticalActivityReadRepository {
  findBySubject(subjectId: number, visibleOnly: boolean): Promise<Result<PracticalActivitySummaryDto[]>>;
  findById(id: number): Promise<Result<PracticalActivityDetailDto | null>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
}

import { Result } from "../../../shared/result";
import { FormDetailDto } from "../../dto/forms/FormDetailDto";

export interface IFormPublicRepository {
  findPublicByToken(token: string): Promise<Result<FormDetailDto | null>>;
  findByTokenForResults(token: string): Promise<Result<{ id: number } | null>>;
}
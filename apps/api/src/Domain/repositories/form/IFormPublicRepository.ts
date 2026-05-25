import { Result } from "@shared/result";
import { FormDetailDto } from "@Domain/dto/forms/FormDetailDto";

export interface IFormPublicRepository {
  findPublicByToken(token: string): Promise<Result<FormDetailDto | null>>;
}
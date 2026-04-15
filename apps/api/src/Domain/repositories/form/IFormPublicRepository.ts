import { Result } from "../../../core/Result";
import { FormDetailDto } from "../../dto/forms/FormDetailDto";

export interface IFormPublicRepository {
  findPublicByToken(token: string): Promise<Result<FormDetailDto | null>>;
}
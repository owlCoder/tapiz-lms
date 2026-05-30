import { Result } from "../../../shared/result";
import { FormDetailDto } from "../../dto/forms/FormDetailDto";

export interface IFormPublicService {
  findPublicByToken(token: string): Promise<Result<FormDetailDto | null>>;
}
import { Result } from "../../../shared/result";
import { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import { IFormPublicRepository } from "../../../Domain/repositories/form/IFormPublicRepository";
import { IFormPublicService } from "../../../Domain/services/form/IFormPublicService";

export class FormPublicService implements IFormPublicService {
  constructor(private formPublicRepo: IFormPublicRepository) {}

  async findPublicByToken(token: string): Promise<Result<FormDetailDto | null>> {
    return this.formPublicRepo.findPublicByToken(token);
  }
}
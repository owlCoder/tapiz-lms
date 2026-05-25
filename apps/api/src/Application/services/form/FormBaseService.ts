import { Result } from "../../../shared/result";
import { FormSummaryDto } from "../../../Domain/dto/forms/FormSummaryDto";
import { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import { CreateFormDto } from "../../../Domain/dto/forms/CreateFormDto";
import { UpdateFormDto } from "../../../Domain/dto/forms/UpdateFormDto";
import { IFormBaseRepository } from "../../../Domain/repositories/form/IFormBaseRepository";
import { IFormBaseService } from "../../../Domain/services/form/IFormBaseService";

export class FormBaseService implements IFormBaseService {
  constructor(private formBaseRepo: IFormBaseRepository) {}

  async listAll(): Promise<Result<FormSummaryDto[]>> {
    return this.formBaseRepo.listAll();
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    return this.formBaseRepo.create(assistantId, dto);
  }

  async findById(formId: number): Promise<Result<FormDetailDto | null>> {
    return this.formBaseRepo.findById(formId);
  }

  async update(formId: number, dto: UpdateFormDto): Promise<Result<void>> {
    return this.formBaseRepo.update(formId, dto);
  }

  async delete(formId: number, assistantId: number): Promise<Result<boolean>> {
    return this.formBaseRepo.delete(formId, assistantId);
  }
}
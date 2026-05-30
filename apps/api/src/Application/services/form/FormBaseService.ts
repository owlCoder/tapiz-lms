import { Result } from "../../../shared/result";
import { FormSummaryDto } from "../../../Domain/dto/forms/FormSummaryDto";
import { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import { CreateFormDto } from "../../../Domain/dto/forms/CreateFormDto";
import { UpdateFormDto } from "../../../Domain/dto/forms/UpdateFormDto";
import { IFormBaseRepository } from "../../../Domain/repositories/form/IFormBaseRepository";
import { IFormBaseService } from "../../../Domain/services/form/IFormBaseService";

export class FormBaseService implements IFormBaseService {
  constructor(private formBaseRepo: IFormBaseRepository) {}

  async listForAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> {
    return this.formBaseRepo.listForAssistant(assistantId);
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    return this.formBaseRepo.create(assistantId, dto);
  }

  async findByIdForAssistant(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>> {
    return this.formBaseRepo.findByIdForAssistant(formId, assistantId);
  }

  async update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> {
    return this.formBaseRepo.update(formId, assistantId, dto);
  }

  async delete(formId: number, assistantId: number): Promise<Result<boolean>> {
    return this.formBaseRepo.delete(formId, assistantId);
  }
}
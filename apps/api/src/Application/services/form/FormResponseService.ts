import { Result } from "../../../shared/result";
import { FormQuestionDto } from "../../../Domain/dto/forms/FormQuestionDto";
import { FormResponseDto } from "../../../Domain/dto/forms/FormResponseDto";
import { IFormResponseRepository } from "../../../Domain/repositories/form/IFormResponseRepository";
import { IFormResponseService } from "../../../Domain/services/form/IFormResponseService";

export class FormResponseService implements IFormResponseService {
  constructor(private formResponseRepo: IFormResponseRepository) {}

  async getResponses(formId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> {
    return this.formResponseRepo.getResponses(formId);
  }

  async submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>> {
    return this.formResponseRepo.submitResponse(token, answers, ip);
  }

  async deleteResponse(responseId: number, assistantId: number): Promise<Result<boolean>> {
    return this.formResponseRepo.deleteResponse(responseId, assistantId);
  }

  async updateResponse(responseId: number, assistantId: number, answers: Record<string, string | string[]>): Promise<Result<boolean>> {
    return this.formResponseRepo.updateResponse(responseId, assistantId, answers);
  }
}
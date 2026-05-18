import { Result } from "../../shared/result";
import { CreateFormDto } from "../../Domain/dto/forms/CreateFormDto";
import { FormDetailDto } from "../../Domain/dto/forms/FormDetailDto";
import { FormQuestionDto } from "../../Domain/dto/forms/FormQuestionDto";
import { FormResponseDto } from "../../Domain/dto/forms/FormResponseDto";
import { FormSummaryDto } from "../../Domain/dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../../Domain/dto/forms/UpdateFormDto";
import { IFormService } from "../../Domain/services/facades/IFormService";
import { IFormBaseService } from "../../Domain/services/form/IFormBaseService";
import { IFormPublicService } from "../../Domain/services/form/IFormPublicService";
import { IFormResponseService } from "../../Domain/services/form/IFormResponseService";

export class FormServiceFacade implements IFormService {
  constructor(
    private baseService: IFormBaseService,
    private responseService: IFormResponseService,
    private publicService: IFormPublicService,
  ) {}

  // Base methods
  async listAll(): Promise<Result<FormSummaryDto[]>> {
    return this.baseService.listAll();
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    return this.baseService.create(assistantId, dto);
  }

  async findById(formId: number): Promise<Result<FormDetailDto | null>> {
    return this.baseService.findById(formId);
  }

  async update(formId: number, dto: UpdateFormDto): Promise<Result<void>> {
    return this.baseService.update(formId, dto);
  }

  async delete(formId: number, assistantId: number): Promise<Result<boolean>> {
    return this.baseService.delete(formId, assistantId);
  }

  // Response methods
  async getResponses(formId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> {
    return this.responseService.getResponses(formId);
  }

  async submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>> {
    return this.responseService.submitResponse(token, answers, ip);
  }

  async deleteResponse(responseId: number, assistantId: number): Promise<Result<boolean>> {
    return this.responseService.deleteResponse(responseId, assistantId);
  }

  async updateResponse(responseId: number, assistantId: number, answers: Record<string, string | string[]>): Promise<Result<boolean>> {
    return this.responseService.updateResponse(responseId, assistantId, answers);
  }

  // Public methods
  async findPublicByToken(token: string): Promise<Result<FormDetailDto | null>> {
    return this.publicService.findPublicByToken(token);
  }
}
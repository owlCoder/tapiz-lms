import type { IFormService } from "../../../Domain/services/form/IFormService";
import type { IFormBaseService } from "../../../Domain/services/form/IFormBaseService";
import type { IFormResponseService } from "../../../Domain/services/form/IFormResponseService";
import type { IFormPublicService } from "../../../Domain/services/form/IFormPublicService";
import type { Result } from "../../../shared/result";
import type { CreateFormDto } from "../../../Domain/dto/forms/CreateFormDto";
import type { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import type { FormQuestionDto } from "../../../Domain/dto/forms/FormQuestionDto";
import type { FormResponseDto } from "../../../Domain/dto/forms/FormResponseDto";
import type { FormSummaryDto } from "../../../Domain/dto/forms/FormSummaryDto";
import type { UpdateFormDto } from "../../../Domain/dto/forms/UpdateFormDto";
import type { FormShareDto, ShareFormDto } from "../../../Domain/dto/forms/FormShareDto";
import type { FormResponseStatsDto } from "../../../Domain/services/form/IFormResponseService";

export class FormService implements IFormService {
  constructor(
    private readonly base: IFormBaseService,
    private readonly response: IFormResponseService,
    private readonly publicSvc: IFormPublicService,
  ) {}

  listForAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> { return this.base.listForAssistant(assistantId); }
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> { return this.base.create(assistantId, dto); }
  findByIdForAssistant(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>> { return this.base.findByIdForAssistant(formId, assistantId); }
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> { return this.base.update(formId, assistantId, dto); }
  delete(formId: number, assistantId: number): Promise<Result<boolean>> { return this.base.delete(formId, assistantId); }

  listShares(formId: number, ownerId: number): Promise<Result<FormShareDto[]>> { return this.base.listShares(formId, ownerId); }
  share(formId: number, ownerId: number, dto: ShareFormDto): Promise<Result<void>> { return this.base.share(formId, ownerId, dto); }
  unshare(formId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>> { return this.base.unshare(formId, ownerId, targetAssistantId); }

  getResponses(formId: number, assistantId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> { return this.response.getResponses(formId, assistantId); }
  getResponseStats(formId: number, assistantId: number): Promise<Result<FormResponseStatsDto | null>> { return this.response.getResponseStats(formId, assistantId); }
  getResponseStatsByToken(token: string): Promise<Result<FormResponseStatsDto | null>> { return this.response.getResponseStatsByToken(token); }
  getPublicResponsesData(token: string): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> { return this.response.getPublicResponsesData(token); }
  submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>> { return this.response.submitResponse(token, answers, ip); }
  deleteResponse(responseId: number, assistantId: number): Promise<Result<boolean>> { return this.response.deleteResponse(responseId, assistantId); }
  updateResponse(responseId: number, assistantId: number, answers: Record<string, string | string[]>): Promise<Result<boolean>> { return this.response.updateResponse(responseId, assistantId, answers); }

  findPublicByToken(token: string): Promise<Result<FormDetailDto | null>> { return this.publicSvc.findPublicByToken(token); }
}

import { CreateFormDto } from "../Domain/dto/forms/CreateFormDto";
import { FormDetailDto } from "../Domain/dto/forms/FormDetailDto";
import { FormResponseDto } from "../Domain/dto/forms/FormResponseDto";
import { FormSummaryDto } from "../Domain/dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../Domain/dto/forms/UpdateFormDto";
import { IFormRepository } from "../Domain/repositories/IFormRepository";
import type { IFormService } from "../Domain/services/IFormService";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import { Result, Err, Ok } from "../core/Result";

export class FormService implements IFormService {
  constructor(private readonly formRepo: IFormRepository) { }

  async listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> {
    return this.formRepo.listByAssistant(assistantId);
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    if (!dto.title) return Err("Naslov je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    return this.formRepo.create(assistantId, dto);
  }

  async getById(formId: number, assistantId: number): Promise<Result<FormDetailDto>> {
    const result = await this.formRepo.findById(formId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Forma nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> {
    return this.formRepo.update(formId, assistantId, dto);
  }

  async delete(formId: number, assistantId: number): Promise<Result<void>> {
    const result = await this.formRepo.delete(formId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Forma nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(undefined);
  }

  async getResponses(formId: number, assistantId: number): Promise<Result<{ questions: any[]; responses: FormResponseDto[] }>> {
    const result = await this.formRepo.getResponses(formId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Forma nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async getPublicForm(token: string): Promise<Result<FormDetailDto>> {
    const result = await this.formRepo.findPublicByToken(token);
    if (!result.ok) return result;
    if (!result.value) return Err("Forma nije dostupna", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async getPublicFormBySlug(slug: string): Promise<Result<FormDetailDto>> {
    const result = await this.formRepo.findPublicBySlug(slug);
    if (!result.ok) return result;
    if (!result.value) return Err("Forma nije dostupna", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async submitResponse(token: string, answers: Record<string, any>, ip: string | null): Promise<Result<void>> {
    if (!answers || typeof answers !== "object") return Err("Odgovori su obavezni", StatusByCode[ErrorCode.VALIDATION]);
    return this.formRepo.submitResponse(token, answers, ip);
  }
}

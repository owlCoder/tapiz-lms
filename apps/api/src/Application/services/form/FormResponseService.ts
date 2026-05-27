import { Result, Ok } from "../../../shared/result";
import { FormQuestionDto } from "../../../Domain/dto/forms/FormQuestionDto";
import { FormResponseDto } from "../../../Domain/dto/forms/FormResponseDto";
import { IFormResponseRepository } from "../../../Domain/repositories/form/IFormResponseRepository";
import { IFormPublicRepository } from "../../../Domain/repositories/form/IFormPublicRepository";
import { IFormResponseService, FormResponseStatsDto } from "../../../Domain/services/form/IFormResponseService";

export class FormResponseService implements IFormResponseService {
  constructor(
    private formResponseRepo: IFormResponseRepository,
    private formPublicRepo: IFormPublicRepository,
  ) {}

  async getResponses(formId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> {
    return this.formResponseRepo.getResponses(formId);
  }

  async getResponseStats(formId: number): Promise<Result<FormResponseStatsDto | null>> {
    const dataResult = await this.formResponseRepo.getResponses(formId);
    if (!dataResult.ok) return dataResult;
    if (!dataResult.value) return Ok(null);

    const { questions, responses } = dataResult.value;
    const stats = questions.map(q => {
      const qKey = String(q.id);
      const allAnswers = responses
        .map(r => r.answers[qKey])
        .filter(a => a !== undefined && a !== null && a !== "");

      if (q.type === "text") {
        return { id: q.id, text: q.label, type: q.type, totalResponses: allAnswers.length, answers: allAnswers.flat() as string[] };
      }

      const opts = Array.isArray(q.options) ? q.options as string[] : [];
      const counts = new Map<string, number>(opts.map(o => [o, 0]));
      for (const ans of allAnswers) {
        const vals = Array.isArray(ans) ? ans : [ans];
        for (const v of vals) {
          counts.set(v as string, (counts.get(v as string) ?? 0) + 1);
        }
      }
      const total = allAnswers.length;
      return {
        id: q.id, text: q.label, type: q.type, totalResponses: total,
        options: Array.from(counts.entries()).map(([text, count]) => ({
          text, count, percentage: total > 0 ? Math.round((count / total) * 100) : 0,
        })),
      };
    });

    return Ok({ questions: stats });
  }

  async getPublicResponsesData(token: string): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> {
    const formResult = await this.formPublicRepo.findByTokenForResults(token);
    if (!formResult.ok) return formResult;
    if (!formResult.value) return Ok(null);
    return this.formResponseRepo.getResponses(formResult.value.id);
  }

  async getResponseStatsByToken(token: string): Promise<Result<FormResponseStatsDto | null>> {
    const formResult = await this.formPublicRepo.findByTokenForResults(token);
    if (!formResult.ok) return formResult;
    if (!formResult.value) return Ok(null);
    return this.getResponseStats(formResult.value.id);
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
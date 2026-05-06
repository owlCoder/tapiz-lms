import { DataSource, Repository } from 'typeorm';
import { Result, Ok, Err } from '../../../core/Result';
import { StatusByCode, ErrorCode } from '../../../core/ErrorCode';
import { FormQuestionDto } from '../../../Domain/dto/forms/FormQuestionDto';
import { FormResponseDto } from '../../../Domain/dto/forms/FormResponseDto';
import { Form } from '../../../Domain/models/Form';
import { FormResponse } from '../../../Domain/models/FormResponse';
import { IFormResponseRepository } from '../../../Domain/repositories/form/IFormResponseRepository';

export class FormResponseRepository implements IFormResponseRepository {
  private formRepo: Repository<Form>;
  private responseRepo: Repository<FormResponse>;

  constructor(dataSource: DataSource) {
    this.formRepo = dataSource.getRepository(Form);
    this.responseRepo = dataSource.getRepository(FormResponse);
  }

  async getResponses(
    formId: number,
    assistantId: number,
  ): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> {
    try {
      const form = await this.formRepo.findOne({
        where: { id: formId, assistantId },
        relations: ['questions', 'responses'],
        order: {
          questions: { position: 'ASC' },
          responses: { submittedAt: 'DESC' },
        },
      });

      if (!form) return Ok(null);

      const questions: FormQuestionDto[] = form.questions.map(q => ({
        id: q.id,
        label: q.label,
        type: q.type,
        required: q.required,
        options: q.options ?? [],
        position: q.position,
      }));

      const responses = form.responses.map(r => ({
        id: r.id,
        answers: r.answers,
        submittedAt: r.submittedAt,
      }));

      return Ok({ questions, responses });
    } catch {
      return Err('Greška pri učitavanju odgovora', StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async submitResponse(
    token: string,
    answers: Record<string, string | string[]>,
    ip: string | null,
  ): Promise<Result<void>> {
    try {
      const form = await this.formRepo.findOne({
        where: { publicToken: token, isActive: true },
      });

      if (!form) {
        return Err('Forma nije dostupna', StatusByCode[ErrorCode.NOT_FOUND]);
      }

      const now = new Date();
      if (form.openAt && now < form.openAt) return Err('Forma još nije otvorena', StatusByCode[ErrorCode.NOT_FOUND]);
      if (form.closeAt && now > form.closeAt) return Err('Forma je zatvorena', StatusByCode[ErrorCode.NOT_FOUND]);

      const response = this.responseRepo.create({
        formId: form.id,
        answers,
        ip,
      });
      await this.responseRepo.save(response);

      return Ok(undefined);
    } catch {
      return Err('Greška pri čuvanju odgovora', StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
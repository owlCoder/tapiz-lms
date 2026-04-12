// src/Database/repositories/FormRepository.ts
import { DataSource, Not, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { IFormRepository } from '../../Domain/repositories/IFormRepository';
import { ErrorCode, StatusByCode } from '../../core/ErrorCode';
import { Result, Ok, Err } from '../../core/Result';
import { Form } from '../../entities/Form';
import { FormQuestion } from '../../entities/FormQuestion';
import { FormResponse } from '../../entities/FormResponse';
import { CreateFormDto } from '../../Domain/dto/forms/CreateFormDto';
import { FormDetailDto } from '../../Domain/dto/forms/FormDetailDto';
import { FormQuestionDto } from '../../Domain/dto/forms/FormQuestionDto';
import { FormResponseDto } from '../../Domain/dto/forms/FormResponseDto';
import { FormSummaryDto } from '../../Domain/dto/forms/FormSummaryDto';
import { UpdateFormDto } from '../../Domain/dto/forms/UpdateFormDto';

function token(): string {
  return randomBytes(32).toString('hex');
}

export class FormRepository implements IFormRepository {
  private formRepo: Repository<Form>;
  private questionRepo: Repository<FormQuestion>;
  private responseRepo: Repository<FormResponse>;

  constructor(private readonly dataSource: DataSource) {
    this.formRepo = dataSource.getRepository(Form);
    this.questionRepo = dataSource.getRepository(FormQuestion);
    this.responseRepo = dataSource.getRepository(FormResponse);
  }

  async listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> {
    try {
      const forms = await this.formRepo.find({
        where: { assistantId },
        relations: ['responses'],
        order: { createdAt: 'DESC' },
      });

      const summaries: FormSummaryDto[] = forms.map(form => ({
        id: form.id,
        title: form.title,
        description: form.description,
        publicToken: form.publicToken,
        isActive: form.isActive,
        createdAt: form.createdAt,
        responses: form.responses?.length ?? 0,
      }));

      return Ok(summaries);
    } catch (error) {
      console.error('Error in listByAssistant:', error);
      return Err('Greška pri učitavanju formi', StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    try {
      const form = this.formRepo.create({
        title: dto.title,
        description: dto.description ?? null,
        publicToken: token(),
        assistantId,
      });
      await this.formRepo.save(form);

      if (dto.questions && dto.questions.length > 0) {
        const questions = dto.questions.map((q, idx) =>
          this.questionRepo.create({
            formId: form.id,
            label: q.label,
            type: q.type ?? 'text',
            required: q.required ?? false,
            options: q.options ?? [],
            position: idx,
          }),
        );
        await this.questionRepo.save(questions);
      }

      return Ok({ id: form.id, publicToken: form.publicToken });
    } catch (error) {
      console.error('Error in create:', error);
      return Err('Greška pri kreiranju forme', StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>> {
    try {
      const form = await this.formRepo.findOne({
        where: { id: formId, assistantId },
        relations: ['questions'],
        order: { questions: { position: 'ASC' } },
      });

      if (!form) return Ok(null);

      const detail: FormDetailDto = {
        id: form.id,
        title: form.title,
        description: form.description,
        publicToken: form.publicToken,
        isActive: form.isActive,
        createdAt: form.createdAt,
        updatedAt: form.updatedAt,
        questions: form.questions.map(q => ({
          id: q.id,
          label: q.label,
          type: q.type,
          required: q.required,
          options: q.options ?? [],
          position: q.position,
        })),
      };

      return Ok(detail);
    } catch (error) {
      console.error('Error in findById:', error);
      return Err('Greška pri učitavanju forme', StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const formRepo = queryRunner.manager.getRepository(Form);
      const questionRepo = queryRunner.manager.getRepository(FormQuestion);
      const responseRepo = queryRunner.manager.getRepository(FormResponse);

      // 1. Provera vlasništva i dohvatanje osnovnih podataka forme (bez pitanja)
      const form = await formRepo.findOne({
        where: { id: formId, assistantId: assistantId }
      });
      if (!form) {
        await queryRunner.rollbackTransaction();
        return Err("Forma nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
      }

      // 2. Prepare form scalar field updates (no relations — TypeORM update() doesn't support them)
      const formUpdateData: { title?: string; description?: string | null; isActive?: boolean } = {};
      if (dto.title !== undefined) formUpdateData.title = dto.title;
      if (dto.description !== undefined) formUpdateData.description = dto.description;
      if (dto.isActive !== undefined) formUpdateData.isActive = dto.isActive;

      // 4. Apply form updates
      if (Object.keys(formUpdateData).length > 0) {
        await formRepo.update(formId, formUpdateData);
      }

      // 5. Obrada pitanja (ako su prosleđena)
      if (dto.questions !== undefined) {
        const existingQuestions = await questionRepo.find({
          where: { formId: formId },
          order: { position: 'ASC' }
        });
        const newQuestions = dto.questions;

        const existingIds = new Set(existingQuestions.map(q => q.id));
        const newIds = new Set(newQuestions.filter(q => q.id).map(q => q.id as number));
        const removedIds = [...existingIds].filter(id => !newIds.has(id));

        // Brisanje odgovora za uklonjena pitanja
        if (removedIds.length > 0) {
          const responses = await responseRepo.find({ where: { formId: formId } });
          for (const resp of responses) {
            const answers = resp.answers;
            let changed = false;
            for (const id of removedIds) {
              if (answers && answers[id.toString()] !== undefined) {
                delete answers[id.toString()];
                changed = true;
              }
            }
            if (changed) {
              resp.answers = answers;
              await responseRepo.save(resp);
            }
          }
        }

        // Ažuriranje postojećih pitanja
        for (const existingQ of existingQuestions) {
          const matchingNew = newQuestions.find(nq => nq.id === existingQ.id);
          if (matchingNew) {
          const resolvedOptions = matchingNew.options ?? existingQ.options;
            await questionRepo.update(existingQ.id, {
              label: matchingNew.label,
              type: matchingNew.type ?? existingQ.type,
              required: matchingNew.required ?? existingQ.required,
              // Cast to object — TypeORM stores JSON columns as-is; the union type
              // confuses _QueryDeepPartialEntity but the value is always serializable
              options: resolvedOptions as object & (Record<string, unknown> | unknown[]),
              position: matchingNew.position ?? existingQ.position,
            });
          } else {
            await questionRepo.remove(existingQ);
          }
        }

        // Dodavanje novih pitanja
        for (const newQ of newQuestions) {
          if (newQ.id === undefined) {
            const newQuestion = questionRepo.create({
              formId: formId,
              label: newQ.label,
              type: newQ.type ?? "text",
              required: newQ.required ?? false,
              options: newQ.options ?? [],
              position: newQ.position ?? 0,
            });
            await questionRepo.save(newQuestion);
          }
        }
      }

      await queryRunner.commitTransaction();
      return Ok(undefined);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error("Greška pri ažuriranju forme:", error);
      return Err("Greška pri ažuriranju forme", StatusByCode[ErrorCode.INTERNAL]);
    } finally {
      await queryRunner.release();
    }
  }

  async delete(formId: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.formRepo.delete({ id: formId, assistantId });
      return Ok(result.affected !== undefined && (result.affected ?? 0) > 0);
    } catch (error) {
      console.error('Error in delete:', error);
      return Err('Greška pri brisanju forme', StatusByCode[ErrorCode.INTERNAL]);
    }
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
    } catch (error) {
      console.error('Error in getResponses:', error);
      return Err('Greška pri učitavanju odgovora', StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findPublicByToken(token: string): Promise<Result<FormDetailDto | null>> {
    try {
      const form = await this.formRepo.findOne({
        where: { publicToken: token, isActive: true },
        relations: ['questions'],
        order: { questions: { position: 'ASC' } },
      });

      if (!form) return Ok(null);

      const detail: FormDetailDto = {
        id: form.id,
        title: form.title,
        description: form.description,
        publicToken: form.publicToken,
        isActive: form.isActive,
        createdAt: form.createdAt,
        updatedAt: form.updatedAt,
        questions: form.questions.map(q => ({
          id: q.id,
          label: q.label,
          type: q.type,
          required: q.required,
          options: q.options ?? [],
          position: q.position,
        })),
      };

      return Ok(detail);
    } catch (error) {
      console.error('Error in findPublicByToken:', error);
      return Err('Greška pri učitavanju forme', StatusByCode[ErrorCode.INTERNAL]);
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

      const response = this.responseRepo.create({
        formId: form.id,
        answers,
        ip,
      });
      await this.responseRepo.save(response);

      return Ok(undefined);
    } catch (error) {
      console.error('Error in submitResponse:', error);
      return Err('Greška pri čuvanju odgovora', StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
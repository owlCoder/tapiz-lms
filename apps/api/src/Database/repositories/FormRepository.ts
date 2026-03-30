// src/Database/repositories/FormRepository.ts
import { DataSource, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { IFormRepository } from '../../Domain/repositories/IFormRepository';
import { ErrorCode, StatusByCode } from '../../core/ErrorCode';
import { Result, Ok, Err } from '../../core/Result';
import { Form } from '../../entities/Form';
import { FormQuestion } from '../../entities/FormQuestion';
import { FormResponse } from '../../entities/FormResponse';
import { CreateFormDto } from '../../Domain/dto/forms/CreateFormDto';
import { FormDetailDto } from '../../Domain/dto/forms/FormDetailDto';
import { FormResponseDto } from '../../Domain/dto/forms/FormResponseDto';
import { FormSummaryDto } from '../../Domain/dto/forms/FormSummaryDto';
import { UpdateFormDto } from '../../Domain/dto/forms/UpdateFormDto';
import { generateUniqueSlug, slugify } from '../../helpers/formSlugHelper';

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

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string; slug: string | null }>> {
    try {
      // Generate slug if not provided
      let finalSlug: string | null = null;
      if (dto.slug) {
        // Validate slug: only alphanumeric and hyphens, max 64
        if (!/^[a-z0-9-]+$/.test(dto.slug) || dto.slug.length > 64) {
          return Err('Slug može sadržavati samo mala slova, brojeve i crtice, max 64 karaktera', StatusByCode[ErrorCode.VALIDATION]);
        }
        // Ensure uniqueness
        finalSlug = await generateUniqueSlug(this.formRepo, dto.slug);
      } else {
        // Auto‑generate from title
        const baseSlug = slugify(dto.title);
        finalSlug = await generateUniqueSlug(this.formRepo, baseSlug);
      }

      const form = this.formRepo.create({
        title: dto.title,
        description: dto.description ?? null,
        publicToken: token(),
        slug: finalSlug,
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

      return Ok({ id: form.id, publicToken: form.publicToken, slug: form.slug });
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
        slug: form.slug,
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
    try {
      const form = await this.formRepo.findOne({
        where: { id: formId, assistantId },
      });

      if (!form) {
        return Err('Forma nije pronađena', StatusByCode[ErrorCode.NOT_FOUND]);
      }

      // Update fields
      if (dto.title !== undefined) form.title = dto.title;
      if (dto.description !== undefined) form.description = dto.description;
      if (dto.isActive !== undefined) form.isActive = dto.isActive;

      // Update slug if provided
      if (dto.slug !== undefined) {
        if (dto.slug === null) {
          // Allow clearing the slug
          form.slug = null;
        } else {
          if (!/^[a-z0-9-]+$/.test(dto.slug) || dto.slug.length > 64) {
            return Err('Slug može sadržavati samo mala slova, brojeve i crtice, max 64 karaktera', StatusByCode[ErrorCode.VALIDATION]);
          }
          form.slug = await generateUniqueSlug(this.formRepo, dto.slug, form.id);
        }
      }

      form.updatedAt = new Date();
      await this.formRepo.save(form);

      if (dto.questions !== undefined) {
        await this.questionRepo.delete({ formId: form.id });
        if (dto.questions.length > 0) {
          const newQuestions = dto.questions.map((q, idx) =>
            this.questionRepo.create({
              formId: form.id,
              label: q.label,
              type: q.type ?? 'text',
              required: q.required ?? false,
              options: q.options ?? [],
              position: idx,
            }),
          );
          await this.questionRepo.save(newQuestions);
        }
      }

      return Ok(undefined);
    } catch (error) {
      console.error('Error in update:', error);
      return Err('Greška pri ažuriranju forme', StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findPublicBySlug(slug: string): Promise<Result<FormDetailDto | null>> {
    try {
      const form = await this.formRepo.findOne({
        where: { slug, isActive: true },
        relations: ['questions'],
        order: { questions: { position: 'ASC' } },
      });

      if (!form) return Ok(null);

      const detail: FormDetailDto = {
        id: form.id,
        title: form.title,
        description: form.description,
        publicToken: form.publicToken,
        slug: form.slug,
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
      console.error('Error in findPublicBySlug:', error);
      return Err('Greška pri učitavanju forme', StatusByCode[ErrorCode.INTERNAL]);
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
  ): Promise<Result<{ questions: any[]; responses: FormResponseDto[] } | null>> {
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

      const questions = form.questions.map(q => ({
        id: q.id,
        label: q.label,
        type: q.type,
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
        slug: form.slug,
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
    answers: Record<string, any>,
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
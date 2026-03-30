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
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const formRepo = queryRunner.manager.getRepository(Form);
      const questionRepo = queryRunner.manager.getRepository(FormQuestion);
      const responseRepo = queryRunner.manager.getRepository(FormResponse);

      // 1. Učitaj formu sa pitanjima i proveri vlasništvo
      const form = await formRepo.findOne({
        where: { id: formId, assistant: { id: assistantId } },
        relations: ["questions"]
      });
      if (!form) {
        await queryRunner.rollbackTransaction();
        return Err("Forma nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
      }

      // 2. Ažuriranje osnovnih polja
      if (dto.title !== undefined) form.title = dto.title;
      if (dto.description !== undefined) form.description = dto.description;
      if (dto.isActive !== undefined) form.isActive = dto.isActive;

      // 3. Ažuriranje sluga (publicToken) uz proveru jedinstvenosti
      if (dto.slug !== undefined) {
        if (dto.slug) {
          const existing = await formRepo.findOne({
            where: { publicToken: dto.slug, id: Not(formId) }
          });
          if (existing) {
            await queryRunner.rollbackTransaction();
            return Err("Slug je već zauzet", StatusByCode[ErrorCode.CONFLICT]);
          }
          form.publicToken = dto.slug;
        } else {
          // Ako je slug prazan, generiši novi
          form.publicToken = Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
        }
      }

      // 4. Obrada pitanja
      const existingQuestions = form.questions;
      const newQuestions = dto.questions ?? [];

      // Mapiranje ID-jeva (samo ako postoje)
      const existingIds = new Set(existingQuestions.map(q => q.id));
      const newIds = new Set(newQuestions.filter(q => q.id !== undefined).map(q => q.id as number));
      const removedIds = [...existingIds].filter(id => !newIds.has(id));

      // 5. Ako postoje uklonjena pitanja, izbriši odgovore koji se odnose na njih
      if (removedIds.length > 0) {
        const responses = await responseRepo.find({ where: { form: { id: formId } } });
        for (const resp of responses) {
          const answers = resp.answers as Record<string, any>;
          let changed = false;
          for (const id of removedIds) {
            if (answers[id.toString()] !== undefined) {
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

      // 6. Ažuriranje postojećih pitanja i brisanje onih koji su uklonjeni
      for (const existingQ of existingQuestions) {
        const matchingNew = newQuestions.find(nq => nq.id === existingQ.id);
        if (matchingNew) {
          // Ažuriraj postojeće pitanje
          existingQ.label = matchingNew.label;
          existingQ.type = matchingNew.type ?? existingQ.type;
          existingQ.required = matchingNew.required ?? existingQ.required;
          existingQ.options = matchingNew.options ?? existingQ.options;
          existingQ.position = matchingNew.position ?? existingQ.position;
          await questionRepo.save(existingQ);
        } else {
          // Ukloni pitanje
          await questionRepo.remove(existingQ);
        }
      }

      // 7. Dodavanje novih pitanja (bez ID-ja)
      for (const newQ of newQuestions) {
        if (newQ.id === undefined) {
          const newQuestion = questionRepo.create({
            formId: form.id,
            label: newQ.label,
            type: newQ.type ?? "text",
            required: newQ.required ?? false,
            options: newQ.options ?? [],
            position: newQ.position ?? 0,
          });
          await questionRepo.save(newQuestion);
        }
      }

      // 8. Sačuvaj formu
      await formRepo.save(form);

      // 9. Potvrdi transakciju
      await queryRunner.commitTransaction();
      return Ok(undefined);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      return Err("Greška pri ažuriranju forme", StatusByCode[ErrorCode.INTERNAL]);
    } finally {
      await queryRunner.release();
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
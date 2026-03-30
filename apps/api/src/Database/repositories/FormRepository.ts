import { DataSource } from "typeorm";
import { randomBytes } from "crypto";
import {
  IFormRepository, FormSummaryDto, FormDetailDto, FormQuestionDto,
  FormResponseDto, CreateFormDto, UpdateFormDto,
} from "../../Domain/repositories/IFormRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

function token(): string { return randomBytes(32).toString("hex"); }

export class FormRepository implements IFormRepository {
  constructor(private readonly dataSource: DataSource) {}

  async listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> {
    try {
      const rows = await this.dataSource.query(
        `SELECT f.id, f.title, f.description, f."publicToken", f."isActive", f."createdAt",
                COUNT(r.id)::int AS responses
         FROM forms f
         LEFT JOIN form_responses r ON r.form_id = f.id
         WHERE f.assistant_id = $1
         GROUP BY f.id
         ORDER BY f."createdAt" DESC`,
        [assistantId],
      );
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju formi", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    try {
      const [form] = await this.dataSource.query(
        `INSERT INTO forms (title, description, "publicToken", assistant_id)
         VALUES ($1, $2, $3, $4) RETURNING id, "publicToken"`,
        [dto.title, dto.description ?? null, token(), assistantId],
      );
      if (dto.questions && dto.questions.length > 0) {
        for (let i = 0; i < dto.questions.length; i++) {
          const q = dto.questions[i];
          await this.dataSource.query(
            `INSERT INTO form_questions (form_id, label, type, required, options, position)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [form.id, q.label, q.type ?? "text", q.required ?? false, q.options ? JSON.stringify(q.options) : null, i],
          );
        }
      }
      return Ok({ id: form.id, publicToken: form.publicToken });
    } catch {
      return Err("Greška pri kreiranju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>> {
    try {
      const [form] = await this.dataSource.query(
        `SELECT * FROM forms WHERE id = $1 AND assistant_id = $2`,
        [formId, assistantId],
      );
      if (!form) return Ok(null);
      const questions = await this.dataSource.query(
        `SELECT * FROM form_questions WHERE form_id = $1 ORDER BY position ASC`,
        [form.id],
      );
      return Ok({ ...form, questions: questions.map((q: any) => ({ ...q, options: q.options ? JSON.parse(q.options) : [] })) });
    } catch {
      return Err("Greška pri učitavanju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> {
    try {
      const [form] = await this.dataSource.query(
        `SELECT id FROM forms WHERE id = $1 AND assistant_id = $2`, [formId, assistantId],
      );
      if (!form) return Err("Forma nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
      await this.dataSource.query(
        `UPDATE forms SET title = COALESCE($1, title), description = COALESCE($2, description),
         "isActive" = COALESCE($3, "isActive"), "updatedAt" = NOW() WHERE id = $4`,
        [dto.title ?? null, dto.description ?? null, dto.isActive ?? null, form.id],
      );
      if (dto.questions) {
        await this.dataSource.query(`DELETE FROM form_questions WHERE form_id = $1`, [form.id]);
        for (let i = 0; i < dto.questions.length; i++) {
          const q = dto.questions[i];
          await this.dataSource.query(
            `INSERT INTO form_questions (form_id, label, type, required, options, position)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [form.id, q.label, q.type ?? "text", q.required ?? false, q.options ? JSON.stringify(q.options) : null, i],
          );
        }
      }
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(formId: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.dataSource.query(
        `DELETE FROM forms WHERE id = $1 AND assistant_id = $2 RETURNING id`,
        [formId, assistantId],
      );
      return Ok(result.length > 0);
    } catch {
      return Err("Greška pri brisanju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getResponses(formId: number, assistantId: number): Promise<Result<{ questions: any[]; responses: FormResponseDto[] } | null>> {
    try {
      const [form] = await this.dataSource.query(
        `SELECT id FROM forms WHERE id = $1 AND assistant_id = $2`, [formId, assistantId],
      );
      if (!form) return Ok(null);
      const questions = await this.dataSource.query(
        `SELECT id, label, type, position FROM form_questions WHERE form_id = $1 ORDER BY position ASC`, [form.id],
      );
      const responses = await this.dataSource.query(
        `SELECT id, answers, "submittedAt" FROM form_responses WHERE form_id = $1 ORDER BY "submittedAt" DESC`, [form.id],
      );
      return Ok({ questions, responses });
    } catch {
      return Err("Greška pri učitavanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findPublicByToken(token: string): Promise<Result<FormDetailDto | null>> {
    try {
      const [form] = await this.dataSource.query(
        `SELECT id, title, description FROM forms WHERE "publicToken" = $1 AND "isActive" = TRUE`, [token],
      );
      if (!form) return Ok(null);
      const questions = await this.dataSource.query(
        `SELECT id, label, type, required, options, position FROM form_questions WHERE form_id = $1 ORDER BY position ASC`, [form.id],
      );
      return Ok({ ...form, questions: questions.map((q: any) => ({ ...q, options: q.options ? JSON.parse(q.options) : [] })) });
    } catch {
      return Err("Greška pri učitavanju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async submitResponse(token: string, answers: Record<string, any>, ip: string | null): Promise<Result<void>> {
    try {
      const [form] = await this.dataSource.query(
        `SELECT id FROM forms WHERE "publicToken" = $1 AND "isActive" = TRUE`, [token],
      );
      if (!form) return Err("Forma nije dostupna", StatusByCode[ErrorCode.NOT_FOUND]);
      await this.dataSource.query(
        `INSERT INTO form_responses (form_id, answers, ip) VALUES ($1, $2, $3)`,
        [form.id, JSON.stringify(answers), ip],
      );
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

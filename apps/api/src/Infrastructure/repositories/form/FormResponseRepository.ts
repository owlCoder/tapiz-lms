import { eq, and, asc, desc, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { forms, formQuestions, formResponses, formShares } from "../../db/schema";
import { Result, Ok, Err } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import { FormQuestionDto } from "../../../Domain/dto/forms/FormQuestionDto";
import { FormResponseDto } from "../../../Domain/dto/forms/FormResponseDto";
import { IFormResponseRepository } from "../../../Domain/repositories/form/IFormResponseRepository";

function normalizeAnswers(input: unknown): Record<string, string | string[]> {
  if (!input || typeof input !== "object") return {};
  const out: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (Array.isArray(value)) {
      out[key] = value.map(v => String(v));
      continue;
    }
    out[key] = String(value ?? "");
  }
  return out;
}

export class FormResponseRepository implements IFormResponseRepository {
  constructor(private readonly db: Db) {}

  async getResponses(formId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> {
    try {
      const formRows = await this.db.select({ id: forms.id }).from(forms)
        .where(eq(forms.id, formId)).limit(1);
      if (!formRows[0]) return Ok(null);

      const [questions, responses] = await Promise.all([
        this.db.select().from(formQuestions).where(eq(formQuestions.formId, formId)).orderBy(asc(formQuestions.position)),
        this.db.select().from(formResponses).where(eq(formResponses.formId, formId)).orderBy(desc(formResponses.submittedAt)).limit(1000),
      ]);

      return Ok({
        questions: questions.map(q => ({
          id: q.id, label: q.label, type: q.type, required: q.required,
          options: (q.options as unknown[]) ?? [], position: q.position,
        })),
        responses: responses.map(r => ({
          id: r.id, answers: normalizeAnswers(r.answers), submittedAt: r.submittedAt,
        })),
      });
    } catch {
      return Err("Greška pri učitavanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // Owner or an assistant with an `edit` share on the response's form may manage responses.
  private editAccess(assistantId: number) {
    return or(
      eq(forms.assistantId, assistantId),
      sql`EXISTS (SELECT 1 FROM ${formShares} fs WHERE fs.form_id = ${forms.id} AND fs.assistant_id = ${assistantId} AND fs.permission = 'edit')`,
    );
  }

  async deleteResponse(responseId: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db
        .select({ responseId: formResponses.id })
        .from(formResponses)
        .innerJoin(forms, eq(formResponses.formId, forms.id))
        .where(and(eq(formResponses.id, responseId), this.editAccess(assistantId)))
        .limit(1);
      if (!rows[0]) return Ok(false);
      await this.db.delete(formResponses).where(eq(formResponses.id, responseId));
      return Ok(true);
    } catch {
      return Err("Greška pri brisanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateResponse(responseId: number, assistantId: number, answers: Record<string, string | string[]>): Promise<Result<boolean>> {
    try {
      const rows = await this.db
        .select({ responseId: formResponses.id })
        .from(formResponses)
        .innerJoin(forms, eq(formResponses.formId, forms.id))
        .where(and(eq(formResponses.id, responseId), this.editAccess(assistantId)))
        .limit(1);
      if (!rows[0]) return Ok(false);
      await this.db.update(formResponses).set({ answers }).where(eq(formResponses.id, responseId));
      return Ok(true);
    } catch {
      return Err("Greška pri izmeni odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>> {
    try {
      const formRows = await this.db.select().from(forms)
        .where(and(eq(forms.publicToken, token), eq(forms.isActive, true))).limit(1);
      if (!formRows[0]) return Err("Forma nije dostupna", StatusByCode[ErrorCode.NOT_FOUND]);

      const now = new Date();
      const { openAt, closeAt } = formRows[0];
      if (openAt && now < openAt) return Err("Forma još nije otvorena", StatusByCode[ErrorCode.NOT_FOUND]);
      if (closeAt && now > closeAt) return Err("Forma je zatvorena", StatusByCode[ErrorCode.NOT_FOUND]);

      await this.db.insert(formResponses).values({ formId: formRows[0].id, answers, ip });
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

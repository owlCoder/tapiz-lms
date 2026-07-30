import { eq, and, asc, desc, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { forms, formQuestions, formResponses, formShares } from "../../db/schema";
import { Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { FormQuestionDto } from "../../../Domain/dto/forms/FormQuestionDto";
import { FormResponseDto } from "../../../Domain/dto/forms/FormResponseDto";
import { IFormResponseRepository } from "../../../Domain/repositories/form/IFormResponseRepository";
import { repoTry } from "../repoTry";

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

  getResponses(formId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>> {
    return repoTry("FormResponseRepository.getResponses", MessageCode.INTERNAL_ERROR, async () => {
      const formRows = await this.db.select({ id: forms.id }).from(forms)
        .where(eq(forms.id, formId)).limit(1);
      if (!formRows[0]) return null;

      const [questions, responses] = await Promise.all([
        this.db.select().from(formQuestions).where(eq(formQuestions.formId, formId)).orderBy(asc(formQuestions.position)),
        this.db.select().from(formResponses).where(eq(formResponses.formId, formId)).orderBy(desc(formResponses.submittedAt)).limit(1000),
      ]);

      return {
        questions: questions.map(q => ({
          id: q.id, label: q.label, type: q.type, required: q.required,
          options: (q.options as string[]) ?? [], position: q.position,
          condition: q.condition,
        })),
        responses: responses.map(r => ({
          id: r.id, answers: normalizeAnswers(r.answers), submittedAt: r.submittedAt,
        })),
      };
    });
  }

  // Owner or an assistant with an `edit` share on the response's form may manage responses.
  private editAccess(assistantId: number) {
    return or(
      eq(forms.assistantId, assistantId),
      sql`EXISTS (SELECT 1 FROM ${formShares} fs WHERE fs.form_id = ${forms.id} AND fs.assistant_id = ${assistantId} AND fs.permission = 'edit')`,
    );
  }

  deleteResponse(responseId: number, assistantId: number): Promise<Result<boolean>> {
    return repoTry("FormResponseRepository.deleteResponse", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ responseId: formResponses.id })
        .from(formResponses)
        .innerJoin(forms, eq(formResponses.formId, forms.id))
        .where(and(eq(formResponses.id, responseId), this.editAccess(assistantId)))
        .limit(1);
      if (!rows[0]) return false;
      await this.db.delete(formResponses).where(eq(formResponses.id, responseId));
      return true;
    });
  }

  updateResponse(responseId: number, assistantId: number, answers: Record<string, string | string[]>): Promise<Result<boolean>> {
    return repoTry("FormResponseRepository.updateResponse", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ responseId: formResponses.id })
        .from(formResponses)
        .innerJoin(forms, eq(formResponses.formId, forms.id))
        .where(and(eq(formResponses.id, responseId), this.editAccess(assistantId)))
        .limit(1);
      if (!rows[0]) return false;
      await this.db.update(formResponses).set({ answers }).where(eq(formResponses.id, responseId));
      return true;
    });
  }

  submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>> {
    return repoTry("FormResponseRepository.submitResponse", MessageCode.INTERNAL_ERROR, async () => {
      const formRows = await this.db.select().from(forms)
        .where(and(eq(forms.publicToken, token), eq(forms.isActive, true))).limit(1);
      if (!formRows[0]) return ErrCode(MessageCode.FORM_NOT_AVAILABLE);

      const now = new Date();
      const { openAt, closeAt } = formRows[0];
      if (openAt && now < openAt) return ErrCode(MessageCode.FORM_NOT_OPEN_YET);
      if (closeAt && now > closeAt) return ErrCode(MessageCode.FORM_CLOSED);

      await this.db.insert(formResponses).values({ formId: formRows[0].id, answers, ip });
      return;
    });
  }
}

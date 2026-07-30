import { eq, and, asc } from "drizzle-orm";
import type { Db } from "../../db/index";
import { forms, formQuestions } from "../../db/schema";
import { Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import { IFormPublicRepository } from "../../../Domain/repositories/form/IFormPublicRepository";
import { repoTry } from "../repoTry";

export class FormPublicRepository implements IFormPublicRepository {
  constructor(private readonly db: Db) {}

  findPublicByToken(token: string): Promise<Result<FormDetailDto | null>> {
    return repoTry("FormPublicRepository.findPublicByToken", MessageCode.INTERNAL_ERROR, async () => {
      const formRows = await this.db.select().from(forms)
        .where(and(eq(forms.publicToken, token), eq(forms.isActive, true))).limit(1);
      if (!formRows[0]) return null;

      const form = formRows[0];
      const now = new Date();
      if (form.openAt && now < form.openAt) return null;
      if (form.closeAt && now > form.closeAt) return null;

      const questions = await this.db.select().from(formQuestions)
        .where(eq(formQuestions.formId, form.id)).orderBy(asc(formQuestions.position));

      return {
        id: form.id, assistantId: form.assistantId!, title: form.title, description: form.description,
        publicToken: form.publicToken, isActive: form.isActive, isResultsPublic: form.isResultsPublic,
        openAt: form.openAt, closeAt: form.closeAt, createdAt: form.createdAt, updatedAt: form.updatedAt,
        subjectId: form.subject_id, permission: "view",
        questions: questions.map(q => ({
          id: q.id, label: q.label, type: q.type, required: q.required,
          options: (q.options as string[]) ?? [], position: q.position,
          condition: q.condition,
        })),
      };
    });
  }

  findByTokenForResults(token: string): Promise<Result<{ id: number } | null>> {
    return repoTry("FormPublicRepository.findByTokenForResults", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ id: forms.id, isResultsPublic: forms.isResultsPublic })
        .from(forms)
        .where(eq(forms.publicToken, token))
        .limit(1);
      if (!rows[0]) return null;
      if (!rows[0].isResultsPublic) return ErrCode(MessageCode.RESULTS_NOT_PUBLIC);
      return { id: rows[0].id };
    });
  }
}

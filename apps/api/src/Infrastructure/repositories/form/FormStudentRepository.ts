import { eq, and, asc, desc, isNotNull, lte, gte, or, isNull } from "drizzle-orm";
import type { Db } from "../../db/index";
import { forms, formQuestions, formResponses } from "../../db/schema";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { FormGate } from "../../../Domain/dto/forms/FormGate";
import { StudentFormDetailDto } from "../../../Domain/dto/forms/StudentFormDetailDto";
import { StudentFormResponseDto } from "../../../Domain/dto/forms/StudentFormResponseDto";
import { StudentFormSummaryDto } from "../../../Domain/dto/forms/StudentFormSummaryDto";
import { IFormStudentRepository } from "../../../Domain/repositories/form/IFormStudentRepository";
import { repoTry } from "../repoTry";

function normalizeAnswers(input: unknown): Record<string, string | string[]> {
  if (!input || typeof input !== "object") return {};
  const out: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    out[key] = Array.isArray(value) ? value.map(v => String(v)) : String(value ?? "");
  }
  return out;
}

export class FormStudentRepository implements IFormStudentRepository {
  constructor(private readonly db: Db) {}

  listOpenForSubject(subjectId: number, studentId: number): Promise<Result<StudentFormSummaryDto[]>> {
    return repoTry("FormStudentRepository.listOpenForSubject", MessageCode.INTERNAL_ERROR, async () => {
      const now = new Date();
      // Active, subject-linked, currently within the open window (null bounds = unbounded).
      const rows = await this.db
        .select({
          id: forms.id,
          title: forms.title,
          description: forms.description,
          subjectId: forms.subject_id,
          openAt: forms.openAt,
          closeAt: forms.closeAt,
          createdAt: forms.createdAt,
          responseId: formResponses.id,
        })
        .from(forms)
        .leftJoin(
          formResponses,
          and(eq(formResponses.formId, forms.id), eq(formResponses.studentId, studentId)),
        )
        // Persistence-side mirror of the canonical open-window rule
        // (Domain/utils/formWindow.formWindowError): active + now ∈ [openAt, closeAt].
        .where(and(
          eq(forms.subject_id, subjectId),
          eq(forms.isActive, true),
          or(isNull(forms.openAt), lte(forms.openAt, now)),
          or(isNull(forms.closeAt), gte(forms.closeAt, now)),
        ))
        .orderBy(desc(forms.createdAt));

      return rows.map(r => ({
        id: r.id,
        title: r.title,
        description: r.description,
        subjectId: r.subjectId!,
        openAt: r.openAt,
        closeAt: r.closeAt,
        createdAt: r.createdAt,
        hasResponded: r.responseId != null,
        responseId: r.responseId ?? null,
      }));
    });
  }

  findForFill(formId: number): Promise<Result<StudentFormDetailDto | null>> {
    return repoTry("FormStudentRepository.findForFill", MessageCode.INTERNAL_ERROR, async () => {
      const formRows = await this.db
        .select({
          id: forms.id,
          title: forms.title,
          description: forms.description,
          openAt: forms.openAt,
          closeAt: forms.closeAt,
          subjectId: forms.subject_id,
        })
        .from(forms).where(eq(forms.id, formId)).limit(1);
      if (!formRows[0]) return null;
      const form = formRows[0];

      const questions = await this.db.select().from(formQuestions)
        .where(eq(formQuestions.formId, form.id)).orderBy(asc(formQuestions.position));

      return {
        id: form.id, title: form.title, description: form.description,
        openAt: form.openAt, closeAt: form.closeAt, subjectId: form.subjectId,
        questions: questions.map(q => ({
          id: q.id, label: q.label, type: q.type, required: q.required,
          options: (q.options as string[]) ?? [], position: q.position,
          condition: q.condition,
        })),
      };
    });
  }

  findMyResponse(formId: number, studentId: number): Promise<Result<StudentFormResponseDto | null>> {
    return repoTry("FormStudentRepository.findMyResponse", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select()
        .from(formResponses)
        .where(and(
          eq(formResponses.formId, formId),
          eq(formResponses.studentId, studentId),
          isNotNull(formResponses.studentId),
        ))
        .limit(1);
      if (!rows[0]) return null;
      const r = rows[0];
      return { id: r.id, formId: r.formId, answers: normalizeAnswers(r.answers), submittedAt: r.submittedAt };
    });
  }

  async insertStudentResponse(
    formId: number,
    studentId: number,
    answers: Record<string, string | string[]>,
    ip: string | null,
  ): Promise<Result<{ id: number }>> {
    try {
      const inserted = await this.db.insert(formResponses)
        .values({ formId, studentId, answers, ip })
        .returning({ id: formResponses.id });
      return Ok({ id: inserted[0].id });
    } catch (e) {
      // Partial unique index (form_id, student_id) → already responded.
      // Postgres unique_violation = 23505 (same check the other repos use).
      if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505") {
        return ErrCode(MessageCode.FORM_ALREADY_RESPONDED);
      }
      getAppLogger().error("[FormStudentRepository.insertStudentResponse]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  findFormGate(formId: number): Promise<Result<FormGate | null>> {
    return repoTry("FormStudentRepository.findFormGate", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({
          id: forms.id,
          isActive: forms.isActive,
          openAt: forms.openAt,
          closeAt: forms.closeAt,
          subjectId: forms.subject_id,
        })
        .from(forms)
        .where(eq(forms.id, formId))
        .limit(1);
      return rows[0] ?? null;
    });
  }
}

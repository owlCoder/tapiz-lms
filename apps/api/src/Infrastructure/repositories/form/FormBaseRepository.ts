import { eq, and, asc, desc, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { forms, formQuestions, formResponses } from "../../db/schema";
import { Result, Ok, Err } from "../../../core/Result";
import { StatusByCode, ErrorCode } from "../../../core/ErrorCode";
import { CreateFormDto } from "../../../Domain/dto/forms/CreateFormDto";
import { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import { FormSummaryDto } from "../../../Domain/dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../../../Domain/dto/forms/UpdateFormDto";
import { IFormBaseRepository } from "../../../Domain/repositories/form/IFormBaseRepository";
import { token } from "../../../helpers/form/TokenGenHelper";

export class FormBaseRepository implements IFormBaseRepository {
  constructor(private readonly db: Db) {}

  async listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> {
    try {
      const formRows = await this.db.select().from(forms)
        .where(eq(forms.assistantId, assistantId)).orderBy(desc(forms.createdAt));
      const result: FormSummaryDto[] = await Promise.all(formRows.map(async (form) => {
        const [{ count: responseCount }] = await this.db.select({ count: sql<number>`count(*)::int` })
          .from(formResponses).where(eq(formResponses.formId, form.id));
        return {
          id: form.id, title: form.title, description: form.description,
          publicToken: form.publicToken, isActive: form.isActive,
          openAt: form.openAt, closeAt: form.closeAt, createdAt: form.createdAt,
          responses: responseCount,
        };
      }));
      return Ok(result);
    } catch {
      return Err("Greška pri učitavanju formi", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    try {
      const [form] = await this.db.insert(forms).values({
        title: dto.title,
        description: dto.description ?? null,
        publicToken: token(),
        assistantId,
        openAt: dto.openAt ? new Date(dto.openAt) : null,
        closeAt: dto.closeAt ? new Date(dto.closeAt) : null,
      }).returning();

      if (dto.questions && dto.questions.length > 0) {
        await this.db.insert(formQuestions).values(
          dto.questions.map((q, idx) => ({
            formId: form.id,
            label: q.label,
            type: q.type ?? "text",
            required: q.required ?? false,
            options: q.options ?? [],
            position: idx,
          })),
        );
      }
      return Ok({ id: form.id, publicToken: form.publicToken });
    } catch {
      return Err("Greška pri kreiranju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>> {
    try {
      const formRows = await this.db.select().from(forms)
        .where(and(eq(forms.id, formId), eq(forms.assistantId, assistantId))).limit(1);
      if (!formRows[0]) return Ok(null);
      const form = formRows[0];
      const questions = await this.db.select().from(formQuestions)
        .where(eq(formQuestions.formId, formId)).orderBy(asc(formQuestions.position));
      return Ok({
        id: form.id, title: form.title, description: form.description,
        publicToken: form.publicToken, isActive: form.isActive,
        openAt: form.openAt, closeAt: form.closeAt, createdAt: form.createdAt, updatedAt: form.updatedAt,
        questions: questions.map(q => ({
          id: q.id, label: q.label, type: q.type, required: q.required,
          options: (q.options as any) ?? [], position: q.position,
        })),
      });
    } catch {
      return Err("Greška pri učitavanju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> {
    try {
      await this.db.transaction(async (tx) => {
        const formRows = await tx.select({ id: forms.id }).from(forms)
          .where(and(eq(forms.id, formId), eq(forms.assistantId, assistantId))).limit(1);
        if (!formRows[0]) throw new Error("NOT_FOUND");

        const updateData: Partial<typeof forms.$inferInsert> = {};
        if (dto.title !== undefined) updateData.title = dto.title;
        if (dto.description !== undefined) updateData.description = dto.description;
        if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
        if (dto.openAt !== undefined) updateData.openAt = dto.openAt ? new Date(dto.openAt) : null;
        if (dto.closeAt !== undefined) updateData.closeAt = dto.closeAt ? new Date(dto.closeAt) : null;
        if (Object.keys(updateData).length > 0) {
          updateData.updatedAt = new Date();
          await tx.update(forms).set(updateData).where(eq(forms.id, formId));
        }

        if (dto.questions !== undefined) {
          const existingQs = await tx.select().from(formQuestions).where(eq(formQuestions.formId, formId)).orderBy(asc(formQuestions.position));
          const newQs = dto.questions;
          const existingIds = new Set(existingQs.map(q => q.id));
          const newIds = new Set(newQs.filter(q => q.id).map(q => q.id as number));
          const removedIds = [...existingIds].filter(id => !newIds.has(id));

          if (removedIds.length > 0) {
            const responses = await tx.select().from(formResponses).where(eq(formResponses.formId, formId));
            for (const resp of responses) {
              const answers = { ...(resp.answers as any) };
              let changed = false;
              for (const id of removedIds) {
                if (answers[id.toString()] !== undefined) { delete answers[id.toString()]; changed = true; }
              }
              if (changed) await tx.update(formResponses).set({ answers }).where(eq(formResponses.id, resp.id));
            }
            for (const id of removedIds) await tx.delete(formQuestions).where(eq(formQuestions.id, id));
          }

          for (const existingQ of existingQs) {
            const match = newQs.find(nq => nq.id === existingQ.id);
            if (match) {
              await tx.update(formQuestions).set({
                label: match.label,
                type: match.type ?? existingQ.type,
                required: match.required ?? existingQ.required,
                options: match.options ?? existingQ.options,
                position: match.position ?? existingQ.position,
              }).where(eq(formQuestions.id, existingQ.id));
            }
          }

          for (const newQ of newQs) {
            if (newQ.id === undefined) {
              await tx.insert(formQuestions).values({
                formId,
                label: newQ.label,
                type: newQ.type ?? "text",
                required: newQ.required ?? false,
                options: newQ.options ?? [],
                position: newQ.position ?? 0,
              });
            }
          }
        }
      });
      return Ok(undefined);
    } catch (e: any) {
      if (e.message === "NOT_FOUND") return Err("Forma nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
      return Err("Greška pri ažuriranju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(formId: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db.delete(forms).where(and(eq(forms.id, formId), eq(forms.assistantId, assistantId))).returning({ id: forms.id });
      return Ok(result.length > 0);
    } catch {
      return Err("Greška pri brisanju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

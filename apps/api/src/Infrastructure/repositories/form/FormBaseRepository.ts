import { eq, and, asc, desc, sql, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { forms, formQuestions, formResponses, formShares, assistants } from "../../db/schema";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { StatusByCode, ErrorCode, MessageCode } from "../../../shared/errorCode";
import { CreateFormDto } from "../../../Domain/dto/forms/CreateFormDto";
import { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import { FormSummaryDto } from "../../../Domain/dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../../../Domain/dto/forms/UpdateFormDto";
import { FormShareDto } from "../../../Domain/dto/forms/FormShareDto";
import { FormPermission, FormSharePermission } from "../../../Domain/dto/forms/FormPermission";
import { IFormBaseRepository } from "../../../Domain/repositories/form/IFormBaseRepository";
import { token } from "../../utils/tokenGen";

function buildTextArraySql(values: string[]) {
  return sql`ARRAY[${sql.join(values.map((value) => sql`${value}`), sql`, `)}]::text[]`;
}

function buildJsonbKeyRemovalSql(keys: string[]) {
  return keys.reduce(
    (expr, key) => sql`${expr} - ${key}`,
    sql`${formResponses.answers}`,
  );
}

export class FormBaseRepository implements IFormBaseRepository {
  constructor(private readonly db: Db) {}

  async listForAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> {
    try {
      // Owned forms plus forms shared with this assistant; permission is "owner" when they
      // created it, otherwise the granted share permission. LEFT JOIN form_shares so each
      // form is returned once with the assistant's effective permission.
      const rows = await this.db
        .select({
          id: forms.id, assistantId: forms.assistantId, title: forms.title,
          description: forms.description, publicToken: forms.publicToken,
          isActive: forms.isActive, isResultsPublic: forms.isResultsPublic,
          openAt: forms.openAt, closeAt: forms.closeAt,
          createdAt: forms.createdAt, subjectId: forms.subject_id,
          responses: sql<number>`count(distinct ${formResponses.id})::int`,
          sharePermission: sql<string | null>`max(${formShares.permission})`,
        })
        .from(forms)
        .leftJoin(formResponses, eq(formResponses.formId, forms.id))
        .leftJoin(
          formShares,
          and(eq(formShares.form_id, forms.id), eq(formShares.assistant_id, assistantId)),
        )
        .where(sql`${forms.assistantId} = ${assistantId} OR ${formShares.id} IS NOT NULL`)
        .groupBy(forms.id)
        .orderBy(desc(forms.createdAt));

      return Ok(rows.map(r => {
        const { sharePermission, ...rest } = r;
        const permission: FormPermission =
          r.assistantId === assistantId ? "owner" : (sharePermission as FormPermission);
        return { ...rest, assistantId: rest.assistantId!, permission };
      }));
    } catch {
      return Err("Greška pri učitavanju formi", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    try {
      const result = await this.db.transaction(async (tx) => {
        const [form] = await tx.insert(forms).values({
          title: dto.title,
          description: dto.description ?? null,
          publicToken: token(),
          assistantId,
          subject_id: dto.subjectId ?? null,
          openAt: dto.openAt ? new Date(dto.openAt) : null,
          closeAt: dto.closeAt ? new Date(dto.closeAt) : null,
        }).returning();

        if (dto.questions && dto.questions.length > 0) {
          await tx.insert(formQuestions).values(
            dto.questions.map((q, idx) => ({
              formId: form.id,
              label: q.label,
              type: q.type ?? "text",
              required: q.required ?? false,
              options: q.options ?? [],
              position: idx,
              condition: q.condition ?? null,
            })),
          );
        }
        return { id: form.id, publicToken: form.publicToken };
      });
      return Ok(result);
    } catch {
      return Err("Greška pri kreiranju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByIdForAssistant(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>> {
    try {
      const formRows = await this.db.select().from(forms)
        .where(eq(forms.id, formId)).limit(1);
      if (!formRows[0]) return Ok(null);
      const form = formRows[0];

      // Access if owner or shared. Resolve the effective permission for the DTO.
      let permission: FormPermission;
      if (form.assistantId === assistantId) {
        permission = "owner";
      } else {
        const shareRows = await this.db.select({ permission: formShares.permission }).from(formShares)
          .where(and(eq(formShares.form_id, formId), eq(formShares.assistant_id, assistantId))).limit(1);
        if (!shareRows[0]) return Ok(null);
        permission = shareRows[0].permission as FormPermission;
      }

      const questions = await this.db.select().from(formQuestions)
        .where(eq(formQuestions.formId, formId)).orderBy(asc(formQuestions.position));
      return Ok({
        id: form.id, assistantId: form.assistantId!, title: form.title, description: form.description,
        publicToken: form.publicToken, isActive: form.isActive, isResultsPublic: form.isResultsPublic,
        openAt: form.openAt, closeAt: form.closeAt, createdAt: form.createdAt, updatedAt: form.updatedAt,
        subjectId: form.subject_id, permission,
        questions: questions.map(q => ({
          id: q.id, label: q.label, type: q.type, required: q.required,
          options: (q.options as string[]) ?? [], position: q.position,
          condition: q.condition,
        })),
      });
    } catch {
      return Err("Greška pri učitavanju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> {
    try {
      await this.db.transaction(async (tx) => {
        const formRows = await tx.select({ id: forms.id, assistantId: forms.assistantId }).from(forms)
          .where(eq(forms.id, formId)).limit(1);
        if (!formRows[0]) throw new Error("NOT_FOUND");
        if (formRows[0].assistantId !== assistantId) {
          // Non-owners may update only with an explicit `edit` share.
          const editShare = await tx.select({ id: formShares.id }).from(formShares)
            .where(and(
              eq(formShares.form_id, formId),
              eq(formShares.assistant_id, assistantId),
              eq(formShares.permission, "edit"),
            )).limit(1);
          if (!editShare[0]) throw new Error("FORBIDDEN");
        }

        await this._updateFormFields(tx, formId, dto);

        if (dto.questions !== undefined) {
          await this._syncQuestions(tx, formId, dto.questions);
        }
      });
      return Ok(undefined);
    } catch (e: unknown) {
      if (e instanceof Error && e.message === "NOT_FOUND") return ErrCode(MessageCode.FORM_NOT_FOUND);
      if (e instanceof Error && e.message === "FORBIDDEN") return ErrCode(MessageCode.ACCESS_DENIED);
      return Err("Greška pri ažuriranju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  private async _updateFormFields(tx: Parameters<Parameters<typeof this.db.transaction>[0]>[0], formId: number, dto: UpdateFormDto): Promise<void> {
    const updateData: Partial<typeof forms.$inferInsert> = {};
    if (dto.title           !== undefined) updateData.title           = dto.title;
    if (dto.description     !== undefined) updateData.description     = dto.description;
    if (dto.isActive        !== undefined) updateData.isActive        = dto.isActive;
    if (dto.isResultsPublic !== undefined) updateData.isResultsPublic = dto.isResultsPublic;
    if (dto.openAt          !== undefined) updateData.openAt          = dto.openAt  ? new Date(dto.openAt)  : null;
    if (dto.closeAt         !== undefined) updateData.closeAt         = dto.closeAt ? new Date(dto.closeAt) : null;
    if (Object.keys(updateData).length > 0) {
      updateData.updatedAt = new Date();
      await tx.update(forms).set(updateData).where(eq(forms.id, formId));
    }
  }

  private async _syncQuestions(
    tx: Parameters<Parameters<typeof this.db.transaction>[0]>[0],
    formId: number,
    newQs: NonNullable<UpdateFormDto["questions"]>,
  ): Promise<void> {
    const existingQs = await tx.select().from(formQuestions)
      .where(eq(formQuestions.formId, formId)).orderBy(asc(formQuestions.position));

    const existingIds = new Set(existingQs.map(q => q.id));
    const newIds = new Set(newQs.filter(q => q.id).map(q => q.id as number));
    const removedIds = [...existingIds].filter(id => !newIds.has(id));

    if (removedIds.length > 0) {
      const removedKeys = removedIds.map(String);
      await tx.update(formResponses)
        .set({
          answers: buildJsonbKeyRemovalSql(removedKeys) as unknown as typeof formResponses.$inferInsert.answers,
        })
        .where(and(
          eq(formResponses.formId, formId),
          sql`${formResponses.answers} ?| ${buildTextArraySql(removedKeys)}`,
        ));
      await tx.delete(formQuestions).where(inArray(formQuestions.id, removedIds));
    }

    const newQsMap = new Map(newQs.filter(q => q.id !== undefined).map(q => [q.id as number, q]));
    await Promise.all(
      existingQs.filter(exQ => newQsMap.has(exQ.id)).map(existingQ => {
        const match = newQsMap.get(existingQ.id);
        if (!match) return Promise.resolve();
        return tx.update(formQuestions).set({
          label:     match.label,
          type:      match.type      ?? existingQ.type,
          required:  match.required  ?? existingQ.required,
          options:   match.options   ?? existingQ.options,
          position:  match.position  ?? existingQ.position,
          condition: match.condition !== undefined ? match.condition : existingQ.condition,
        }).where(eq(formQuestions.id, existingQ.id));
      }),
    );

    const insertQs = newQs.filter(q => q.id === undefined);
    if (insertQs.length > 0) {
      await tx.insert(formQuestions).values(insertQs.map(q => ({
        formId,
        label:     q.label,
        type:      q.type      ?? "text",
        required:  q.required  ?? false,
        options:   q.options   ?? [],
        position:  q.position  ?? 0,
        condition: q.condition ?? null,
      })));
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

  async resolvePermission(formId: number, assistantId: number): Promise<Result<FormPermission | null>> {
    try {
      const ownerRows = await this.db.select({ assistantId: forms.assistantId }).from(forms)
        .where(eq(forms.id, formId)).limit(1);
      if (!ownerRows[0]) return Ok(null);
      if (ownerRows[0].assistantId === assistantId) return Ok("owner");
      const shareRows = await this.db.select({ permission: formShares.permission }).from(formShares)
        .where(and(eq(formShares.form_id, formId), eq(formShares.assistant_id, assistantId))).limit(1);
      if (!shareRows[0]) return Ok(null);
      return Ok(shareRows[0].permission as FormPermission);
    } catch {
      return ErrCode(MessageCode.ACCESS_CHECK_FAILED);
    }
  }

  async findOwnership(formId: number): Promise<Result<{ assistantId: number; subjectId: number | null } | null>> {
    try {
      const rows = await this.db.select({ assistantId: forms.assistantId, subjectId: forms.subject_id }).from(forms)
        .where(eq(forms.id, formId)).limit(1);
      if (!rows[0]) return Ok(null);
      return Ok({ assistantId: rows[0].assistantId!, subjectId: rows[0].subjectId });
    } catch {
      return Err("Greška pri proveri forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findShares(formId: number): Promise<Result<FormShareDto[]>> {
    try {
      const rows = await this.db.select({
        assistantId: formShares.assistant_id,
        firstName: assistants.firstName,
        lastName: assistants.lastName,
        email: assistants.email,
        permission: formShares.permission,
      })
        .from(formShares)
        .innerJoin(assistants, eq(assistants.id, formShares.assistant_id))
        .where(eq(formShares.form_id, formId))
        .orderBy(asc(assistants.lastName));
      return Ok(rows.map(r => ({ ...r, permission: r.permission as FormSharePermission })));
    } catch {
      return Err("Greška pri učitavanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsertShare(formId: number, assistantId: number, permission: FormSharePermission, sharedBy: number): Promise<Result<void>> {
    try {
      await this.db.insert(formShares)
        .values({ form_id: formId, assistant_id: assistantId, permission, shared_by: sharedBy })
        .onConflictDoUpdate({
          target: [formShares.form_id, formShares.assistant_id],
          set: { permission, shared_by: sharedBy },
        });
      return Ok(undefined);
    } catch {
      return Err("Greška pri deljenju forme", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async removeShare(formId: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.db.delete(formShares)
        .where(and(eq(formShares.form_id, formId), eq(formShares.assistant_id, assistantId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri uklanjanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

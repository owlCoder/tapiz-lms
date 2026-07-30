import { and, desc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { assistants, documentTemplates } from "../../db/schema";
import type {
  CreateTemplateRow,
  IDocumentTemplateRepository,
} from "../../../Domain/repositories/document/IDocumentTemplateRepository";
import type {
  DocumentTemplateDetail,
  DocumentTemplateListItem,
} from "../../../Domain/dto/documents/DocumentTemplateDto";
import type { TiptapDoc } from "../../../Domain/dto/documents/TiptapContent";
import type { FooterConfig, HeaderConfig, PageConfig } from "../../../Domain/dto/documents/DocumentConfig";
import { Ok, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";

/** Postgres unique-violation; surfaces as a friendly duplicate-name message rather than a 500. */
const PG_UNIQUE_VIOLATION = "23505";

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error
    && (error as { code?: unknown }).code === PG_UNIQUE_VIOLATION;
}

/** Shared by list and detail reads so both surface the author's name identically. */
const LIST_COLUMNS = {
  id: documentTemplates.id,
  name: documentTemplates.name,
  description: documentTemplates.description,
  createdAt: documentTemplates.createdAt,
  authorFirstName: assistants.firstName,
  authorLastName: assistants.lastName,
} as const;

interface ListRow {
  id: number;
  name: string;
  description: string | null;
  createdAt: Date;
  authorFirstName: string | null;
  authorLastName: string | null;
}

function toListItem(row: ListRow): DocumentTemplateListItem {
  // Null when the author's account was removed: `created_by` is ON DELETE SET NULL, so the
  // template outlives them and the gallery simply shows no author.
  const name = [row.authorFirstName, row.authorLastName].filter(Boolean).join(" ").trim();
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdByName: name.length > 0 ? name : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export class DocumentTemplateRepository implements IDocumentTemplateRepository {
  constructor(private readonly db: Db) {}

  listByFaculty(facultyId: number): Promise<Result<DocumentTemplateListItem[]>> {
    return repoTry("DocumentTemplateRepository.listByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select(LIST_COLUMNS)
        .from(documentTemplates)
        // Left join: a template with a deleted author must still appear in the list.
        .leftJoin(assistants, eq(documentTemplates.created_by, assistants.id))
        .where(eq(documentTemplates.faculty_id, facultyId))
        .orderBy(desc(documentTemplates.createdAt));
      return rows.map(toListItem);
    });
  }

  findById(id: number, facultyId: number): Promise<Result<DocumentTemplateDetail | null>> {
    return repoTry("DocumentTemplateRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .select({
          ...LIST_COLUMNS,
          content: documentTemplates.content,
          headerConfig: documentTemplates.header_config,
          footerConfig: documentTemplates.footer_config,
          pageConfig: documentTemplates.page_config,
        })
        .from(documentTemplates)
        .leftJoin(assistants, eq(documentTemplates.created_by, assistants.id))
        // Faculty is part of the predicate, not a post-read check, so a template belonging to
        // another faculty is indistinguishable from one that does not exist.
        .where(and(eq(documentTemplates.id, id), eq(documentTemplates.faculty_id, facultyId)))
        .limit(1);

      if (!row) return null;
      return {
        ...toListItem(row),
        content: row.content as TiptapDoc,
        headerConfig: row.headerConfig as HeaderConfig,
        footerConfig: row.footerConfig as FooterConfig,
        pageConfig: row.pageConfig as PageConfig,
      };
    });
  }

  async create(row: CreateTemplateRow): Promise<Result<DocumentTemplateListItem>> {
    try {
      const [inserted] = await this.db
        .insert(documentTemplates)
        .values({
          faculty_id: row.facultyId,
          name: row.name,
          description: row.description,
          content: row.content,
          header_config: row.headerConfig,
          footer_config: row.footerConfig,
          page_config: row.pageConfig,
          created_by: row.createdBy,
        })
        .returning({
          id: documentTemplates.id,
          name: documentTemplates.name,
          description: documentTemplates.description,
          createdAt: documentTemplates.createdAt,
        });

      return Ok({
        id: inserted.id,
        name: inserted.name,
        description: inserted.description,
        // The author is the caller, so their name is already known upstream; the gallery refetches
        // the list after a save, which fills it in without a join here.
        createdByName: null,
        createdAt: inserted.createdAt.toISOString(),
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        getAppLogger().error("[DocumentTemplateRepository.create]", error);
        return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
      }
      getAppLogger().error("[DocumentTemplateRepository.create]", error);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }

  async rename(
    id: number,
    facultyId: number,
    fields: { name?: string; description?: string | null },
  ): Promise<Result<DocumentTemplateListItem | null>> {
    try {
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (fields.name !== undefined) updates.name = fields.name;
      if (fields.description !== undefined) updates.description = fields.description;

      const [updated] = await this.db
        .update(documentTemplates)
        .set(updates)
        .where(and(eq(documentTemplates.id, id), eq(documentTemplates.faculty_id, facultyId)))
        .returning({
          id: documentTemplates.id,
          name: documentTemplates.name,
          description: documentTemplates.description,
          createdAt: documentTemplates.createdAt,
        });

      if (!updated) return Ok(null);
      return Ok({
        id: updated.id,
        name: updated.name,
        description: updated.description,
        createdByName: null,
        createdAt: updated.createdAt.toISOString(),
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        getAppLogger().error("[DocumentTemplateRepository.rename]", error);
        return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
      }
      getAppLogger().error("[DocumentTemplateRepository.rename]", error);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }

  remove(id: number, facultyId: number): Promise<Result<boolean>> {
    return repoTry("DocumentTemplateRepository.remove", MessageCode.INTERNAL_ERROR, async () => {
      const deleted = await this.db
        .delete(documentTemplates)
        .where(and(eq(documentTemplates.id, id), eq(documentTemplates.faculty_id, facultyId)))
        .returning({ id: documentTemplates.id });
      return deleted.length > 0;
    });
  }
}

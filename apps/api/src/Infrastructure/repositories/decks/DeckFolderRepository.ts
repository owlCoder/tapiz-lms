import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { deckFolders, decks, deckShares } from "../../db/schema";
import { DeckFolder } from "../../../Domain/models/DeckFolder";
import type { IDeckFolderRepository } from "../../../Domain/repositories/deckFolder/IDeckFolderRepository";
import type { SharePermission } from "../../../Domain/dto/decks/DeckPermission";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";

type DeckFolderRow = typeof deckFolders.$inferSelect;

export class DeckFolderRepository implements IDeckFolderRepository {
  constructor(private readonly db: Db) {}

  private map(row: DeckFolderRow): DeckFolder {
    return Object.assign(new DeckFolder(), {
      id: row.id,
      subject_id: row.subject_id,
      parent_id: row.parent_id,
      name: row.name,
      assistant_id: row.assistant_id,
      sort_order: row.sort_order,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async findById(id: number): Promise<Result<DeckFolder | null>> {
    try {
      const [row] = await this.db.select().from(deckFolders).where(eq(deckFolders.id, id));
      return Ok(row ? this.map(row) : null);
    } catch {
      return Err("Greška pri učitavanju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(params: {
    name: string; subjectId: number; parentId: number | null; assistantId: number; sortOrder: number;
  }): Promise<Result<DeckFolder>> {
    try {
      const [row] = await this.db.insert(deckFolders).values({
        name: params.name,
        subject_id: params.subjectId,
        parent_id: params.parentId,
        assistant_id: params.assistantId,
        sort_order: params.sortOrder,
      }).returning();
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri kreiranju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, fields: Partial<{ name: string; sortOrder: number }>): Promise<Result<DeckFolder>> {
    try {
      const updates: Partial<typeof deckFolders.$inferInsert> = { updatedAt: new Date() };
      if (fields.name !== undefined) updates.name = fields.name;
      if (fields.sortOrder !== undefined) updates.sort_order = fields.sortOrder;
      const [row] = await this.db.update(deckFolders).set(updates).where(eq(deckFolders.id, id)).returning();
      if (!row) return ErrCode(MessageCode.FOLDER_NOT_FOUND);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri ažuriranju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async move(id: number, params: { subjectId: number; parentId: number | null; sortOrder: number }): Promise<Result<DeckFolder>> {
    try {
      const [row] = await this.db.update(deckFolders).set({
        subject_id: params.subjectId,
        parent_id: params.parentId,
        sort_order: params.sortOrder,
        updatedAt: new Date(),
      }).where(eq(deckFolders.id, id)).returning();
      if (!row) return ErrCode(MessageCode.FOLDER_NOT_FOUND);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri premeštanju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteAndDetachDecks(id: number): Promise<Result<void>> {
    try {
      // Detach decks in the WHOLE subtree, not just direct children: `deck_folders.parent_id` is
      // ON DELETE CASCADE, so deleting a root folder also removes its subfolders. Matching only
      // `folder_id = id` left subfolder decks to the FK's ON DELETE SET NULL, which moved them to
      // the subject root as a side effect of the cascade rather than as a deliberate step — the
      // decks survived, but nothing in this method actually accounted for them.
      await this.db.update(decks).set({ folder_id: null, updatedAt: new Date() }).where(
        sql`${decks.folder_id} IN (
          WITH RECURSIVE subtree AS (
            SELECT id FROM deck_folders WHERE id = ${id}
            UNION ALL
            SELECT f.id FROM deck_folders f JOIN subtree s ON f.parent_id = s.id
          )
          SELECT id FROM subtree
        )`,
      );
      await this.db.delete(deckFolders).where(eq(deckFolders.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async maxSortOrder(subjectId: number, parentId: number | null): Promise<Result<number>> {
    try {
      const [r] = await this.db
        .select({ max: sql<number>`COALESCE(MAX(${deckFolders.sort_order}), 0)` })
        .from(deckFolders)
        .where(and(
          eq(deckFolders.subject_id, subjectId),
          parentId === null ? isNull(deckFolders.parent_id) : eq(deckFolders.parent_id, parentId),
        ));
      return Ok(r?.max ?? 0);
    } catch {
      return Err("Greška pri čitanju redosleda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsertFolderShare(folderId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>> {
    try {
      await this.db.insert(deckShares)
        .values({ folder_id: folderId, assistant_id: assistantId, permission, shared_by: sharedBy })
        .onConflictDoUpdate({
          target: [deckShares.folder_id, deckShares.assistant_id],
          // `deck_shares_folder_assistant_unique` is a PARTIAL index (WHERE folder_id IS NOT NULL),
          // because a deck share leaves folder_id NULL and vice versa. Postgres will not infer a
          // partial index from a bare column list, so without this predicate every re-share raised
          // "no unique or exclusion constraint matching the ON CONFLICT specification".
          targetWhere: isNotNull(deckShares.folder_id),
          set: { permission, shared_by: sharedBy },
        });
      return Ok(undefined);
    } catch {
      return Err("Greška pri deljenju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async removeFolderShare(folderId: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.db.delete(deckShares)
        .where(and(eq(deckShares.folder_id, folderId), eq(deckShares.assistant_id, assistantId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ukidanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

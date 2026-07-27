import { and, eq, isNotNull, isNull, or, lt, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { decks, deckFolders, deckShares, assistants } from "../../db/schema";
import type { Deck } from "../../../Domain/models/Deck";
import type { IDeckRepository, DeckLeaseRow } from "../../../Domain/repositories/deck/IDeckRepository";
import type { DeckTreeDto } from "../../../Domain/dto/decks/DeckTreeDto";
import type { SharePermission } from "../../../Domain/dto/decks/DeckPermission";
import type { DeckShareListItem } from "../../../Domain/dto/decks/DeckShareDto";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import {
  buildDeckTree,
  buildDeckUpdates,
  mapDeckRow,
  toDeckLeaseRow,
} from "./deckRepositoryHelpers";

export class DeckRepository implements IDeckRepository {
  constructor(private readonly db: Db) {}

  async findTreeBySubject(subjectId: number, assistantId: number): Promise<Result<DeckTreeDto>> {
    try {
      const [folderRows, deckRows, folderShareRows, deckShareRows] = await Promise.all([
        this.db.select().from(deckFolders).where(eq(deckFolders.subject_id, subjectId)),
        // The tree never needs slide bodies — only a count for the "N slajdova" label. Computing
        // it with jsonb_array_length in SQL keeps the (potentially MB-sized) slides column out of
        // the result set entirely; loading it for every deck in the subject just to count would
        // be the single most expensive query in this domain.
        this.db.select({
          id: decks.id,
          title: decks.title,
          folder_id: decks.folder_id,
          owner_assistant_id: decks.owner_assistant_id,
          sort_order: decks.sort_order,
          slide_count: sql<number>`COALESCE(jsonb_array_length(${decks.slides} -> 'slides'), 0)::int`,
          theme_id: sql<string | null>`${decks.deck_config} ->> 'themeId'`,
          locked_at: decks.locked_at,
          /*
           * Who currently holds the edit lease, or NULL when there is none. Expiry is applied
           * HERE rather than shipped to the client: a lease is a wall-clock fact the database
           * already owns, and comparing `editing_expires_at` in the browser would make a stale
           * or skewed client clock render a long-dead lease as "being edited right now".
           */
          editing_by_assistant_id: sql<number | null>`CASE WHEN ${decks.editing_expires_at} > now() THEN ${decks.editing_by_assistant_id} END`,
          updatedAt: decks.updatedAt,
        }).from(decks).where(eq(decks.subject_id, subjectId)),
        this.db
          .select({
            folder_id: deckShares.folder_id,
            permission: deckShares.permission,
            shared_by: deckShares.shared_by,
          })
          .from(deckShares)
          .innerJoin(deckFolders, eq(deckShares.folder_id, deckFolders.id))
          .where(and(eq(deckShares.assistant_id, assistantId), eq(deckFolders.subject_id, subjectId))),
        this.db
          .select({
            deck_id: deckShares.deck_id,
            permission: deckShares.permission,
            shared_by: deckShares.shared_by,
          })
          .from(deckShares)
          .innerJoin(decks, eq(deckShares.deck_id, decks.id))
          .where(and(eq(deckShares.assistant_id, assistantId), eq(decks.subject_id, subjectId))),
      ]);
      return Ok(buildDeckTree(subjectId, assistantId, folderRows, deckRows, folderShareRows, deckShareRows));
    } catch {
      return Err("Greška pri učitavanju prezentacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Deck | null>> {
    try {
      const [row] = await this.db.select().from(decks).where(eq(decks.id, id));
      return Ok(row ? mapDeckRow(row) : null);
    } catch {
      return Err("Greška pri učitavanju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(params: {
    title: string; subjectId: number; folderId: number | null; ownerAssistantId: number; sortOrder: number;
  }): Promise<Result<Deck>> {
    try {
      const [row] = await this.db.insert(decks).values({
        title: params.title,
        subject_id: params.subjectId,
        folder_id: params.folderId,
        owner_assistant_id: params.ownerAssistantId,
        sort_order: params.sortOrder,
      }).returning();
      return Ok(mapDeckRow(row));
    } catch {
      return Err("Greška pri kreiranju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateFields(id: number, fields: Partial<{
    title: string; slides: unknown; deckConfig: unknown;
  }>): Promise<Result<Deck>> {
    try {
      const updates = buildDeckUpdates(fields);
      // `isNull(locked_at)` repeats the service's lock check inside the same statement. The service
      // check runs against a row it read earlier, so a lock landing in between would otherwise slip
      // one write through; here the condition is evaluated by the same UPDATE that writes.
      const [row] = await this.db.update(decks).set(updates)
        .where(and(eq(decks.id, id), isNull(decks.locked_at)))
        .returning();
      if (!row) return ErrCode(MessageCode.DECK_LOCKED);
      return Ok(mapDeckRow(row));
    } catch {
      return Err("Greška pri ažuriranju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateWithLease(id: number, sessionId: string, fields: Partial<{
    title: string; slides: unknown; deckConfig: unknown;
  }>): Promise<Result<Deck | null>> {
    try {
      const updates = buildDeckUpdates(fields);
      const [row] = await this.db.update(decks).set(updates).where(and(
        eq(decks.id, id),
        eq(decks.editing_session_id, sessionId),
        sql`${decks.editing_expires_at} > now()`,
        isNull(decks.locked_at),
      )).returning();
      return Ok(row ? mapDeckRow(row) : null);
    } catch {
      return Err("Greška pri ažuriranju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      // Deleting is the most destructive change of all, so a lock stops it too: the owner unlocks
      // first, which makes discarding a frozen deck a deliberate two-step action.
      const rows = await this.db.delete(decks)
        .where(and(eq(decks.id, id), isNull(decks.locked_at)))
        .returning({ id: decks.id });
      if (!rows.length) return ErrCode(MessageCode.DECK_LOCKED);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async duplicate(source: Deck, params: {
    title: string; ownerAssistantId: number; folderId: number | null; sortOrder: number;
  }): Promise<Result<Deck>> {
    try {
      const [row] = await this.db.insert(decks).values({
        title: params.title,
        subject_id: source.subject_id,
        folder_id: params.folderId,
        owner_assistant_id: params.ownerAssistantId,
        slides: source.slides,
        deck_config: source.deck_config,
        sort_order: params.sortOrder,
      }).returning();
      return Ok(mapDeckRow(row));
    } catch {
      return Err("Greška pri dupliranju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async move(id: number, params: { subjectId: number; folderId: number | null; sortOrder: number }): Promise<Result<Deck>> {
    try {
      const [row] = await this.db.update(decks).set({
        subject_id: params.subjectId,
        folder_id: params.folderId,
        sort_order: params.sortOrder,
        updatedAt: new Date(),
      }).where(and(eq(decks.id, id), isNull(decks.locked_at))).returning();
      if (!row) return ErrCode(MessageCode.DECK_LOCKED);
      return Ok(mapDeckRow(row));
    } catch {
      return Err("Greška pri premeštanju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setLock(id: number, locked: boolean, byAssistantId: number): Promise<Result<Deck>> {
    try {
      // Locking clears the edit lease in the same statement: whoever was editing loses the right to
      // save immediately, instead of keeping it until their lease happens to expire.
      const [row] = await this.db.update(decks).set(
        locked
          ? {
            locked_at: new Date(),
            locked_by_assistant_id: byAssistantId,
            editing_session_id: null,
            editing_by_assistant_id: null,
            editing_expires_at: null,
            updatedAt: new Date(),
          }
          : { locked_at: null, locked_by_assistant_id: null, updatedAt: new Date() },
      ).where(eq(decks.id, id)).returning();
      if (!row) return ErrCode(MessageCode.DECK_NOT_FOUND);
      return Ok(mapDeckRow(row));
    } catch {
      return Err("Greška pri zaključavanju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async maxSortOrder(subjectId: number, folderId: number | null): Promise<Result<number>> {
    try {
      const [r] = await this.db
        .select({ max: sql<number>`COALESCE(MAX(${decks.sort_order}), 0)` })
        .from(decks)
        .where(and(
          eq(decks.subject_id, subjectId),
          folderId === null ? isNull(decks.folder_id) : eq(decks.folder_id, folderId),
        ));
      return Ok(r?.max ?? 0);
    } catch {
      return Err("Greška pri čitanju redosleda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async acquireLease(id: number, assistantId: number, sessionId: string, ttlSeconds: number): Promise<Result<DeckLeaseRow | null>> {
    try {
      // Single atomic conditional UPDATE (no multi-round-trip transaction — Vercel rule).
      // Same rule as documents: the lease can be taken when free, expired, already this session's,
      // or held by THIS SAME assistant (their other tab). A *different* assistant must wait for
      // expiry, which is what prevents cross-user clobber.
      const [row] = await this.db.update(decks).set({
        editing_session_id: sessionId,
        editing_by_assistant_id: assistantId,
        editing_expires_at: sql`now() + (${ttlSeconds} * interval '1 second')`,
      }).where(and(
        eq(decks.id, id),
        // A locked deck never hands out an edit lease, whoever asks.
        isNull(decks.locked_at),
        or(
          isNull(decks.editing_expires_at),
          lt(decks.editing_expires_at, sql`now()`),
          eq(decks.editing_session_id, sessionId),
          eq(decks.editing_by_assistant_id, assistantId),
        ),
      )).returning();
      return Ok(row ? toDeckLeaseRow(row) : null);
    } catch {
      return Err("Greška pri zaključavanju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async refreshLease(id: number, sessionId: string, ttlSeconds: number): Promise<Result<DeckLeaseRow | null>> {
    try {
      const [row] = await this.db.update(decks).set({
        editing_expires_at: sql`now() + (${ttlSeconds} * interval '1 second')`,
      }).where(and(
        eq(decks.id, id),
        eq(decks.editing_session_id, sessionId),
        sql`${decks.editing_expires_at} > now()`,
        isNull(decks.locked_at),
      )).returning();
      return Ok(row ? toDeckLeaseRow(row) : null);
    } catch {
      return Err("Greška pri produžavanju zaključavanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async releaseLeaseBestEffort(id: number, sessionId: string): Promise<Result<void>> {
    try {
      await this.db.update(decks).set({
        editing_session_id: null,
        editing_by_assistant_id: null,
        editing_expires_at: null,
      }).where(and(eq(decks.id, id), eq(decks.editing_session_id, sessionId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri otključavanju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findDeckShare(deckId: number, assistantId: number): Promise<Result<SharePermission | null>> {
    try {
      const [row] = await this.db.select({ permission: deckShares.permission })
        .from(deckShares)
        .where(and(eq(deckShares.deck_id, deckId), eq(deckShares.assistant_id, assistantId)));
      return Ok(row ? (row.permission as SharePermission) : null);
    } catch {
      return Err("Greška pri proveri deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * Walks the folder's ANCESTOR CHAIN, not just the folder itself: folders may nest two levels
   * (`validateParent` allows depth ≤ 1), so a deck inside a subfolder must also inherit a share
   * placed on the parent folder. Checking only the deck's direct folder denied access to a deck
   * the UI already displayed inside a shared folder subtree.
   *
   * Returns the STRONGEST grant found anywhere on the chain, so `edit` on the parent is not
   * downgraded by a `view` on the child.
   */
  async findFolderShareForDeck(folderId: number, assistantId: number): Promise<Result<SharePermission | null>> {
    try {
      const rows = await this.db.execute(sql`
        WITH RECURSIVE ancestry AS (
          SELECT id, parent_id FROM deck_folders WHERE id = ${folderId}
          UNION ALL
          SELECT f.id, f.parent_id FROM deck_folders f JOIN ancestry a ON f.id = a.parent_id
        )
        SELECT ds.permission
        FROM deck_shares ds
        WHERE ds.assistant_id = ${assistantId}
          AND ds.folder_id IN (SELECT id FROM ancestry)
        -- Explicit precedence, NOT MAX(): 'edit' sorts BEFORE 'view' alphabetically, so an
        -- aggregate would return the weaker grant and silently downgrade an edit share.
        ORDER BY CASE ds.permission WHEN 'edit' THEN 0 ELSE 1 END
        LIMIT 1
      `);
      const permission = (rows.rows[0] as { permission: string | null } | undefined)?.permission ?? null;
      return Ok(permission ? (permission as SharePermission) : null);
    } catch {
      return Err("Greška pri proveri deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listDeckShares(deckId: number): Promise<Result<DeckShareListItem[]>> {
    try {
      const rows = await this.db
        .select({
          assistantId: assistants.id,
          firstName:   assistants.firstName,
          lastName:    assistants.lastName,
          email:       assistants.email,
          permission:  deckShares.permission,
        })
        .from(deckShares)
        .innerJoin(assistants, eq(assistants.id, deckShares.assistant_id))
        .where(eq(deckShares.deck_id, deckId));
      return Ok(rows.map((r) => ({ ...r, permission: r.permission as SharePermission })));
    } catch {
      return Err("Greška pri učitavanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsertDeckShare(deckId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>> {
    try {
      await this.db.insert(deckShares)
        .values({ deck_id: deckId, assistant_id: assistantId, permission, shared_by: sharedBy })
        .onConflictDoUpdate({
          target: [deckShares.deck_id, deckShares.assistant_id],
          // Partial index (WHERE deck_id IS NOT NULL) — see the note in
          // DeckFolderRepository.upsertFolderShare. Required for the index to be inferable.
          targetWhere: isNotNull(deckShares.deck_id),
          set: { permission, shared_by: sharedBy },
        });
      return Ok(undefined);
    } catch {
      return Err("Greška pri deljenju prezentacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async removeDeckShare(deckId: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.db.delete(deckShares)
        .where(and(eq(deckShares.deck_id, deckId), eq(deckShares.assistant_id, assistantId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ukidanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countUnseenShares(assistantId: number): Promise<Result<number>> {
    try {
      const [r] = await this.db.select({ count: sql<number>`COUNT(*)::int` })
        .from(deckShares)
        .where(and(
          eq(deckShares.assistant_id, assistantId),
          sql`${deckShares.createdAt} > COALESCE(
            (SELECT last_deck_shared_seen_at FROM assistants WHERE id = ${assistantId}),
            'epoch'::timestamptz
          )`,
        ));
      return Ok(r?.count ?? 0);
    } catch {
      return Err("Greška pri brojanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markSharesSeen(assistantId: number): Promise<Result<void>> {
    try {
      await this.db.execute(sql`UPDATE assistants SET last_deck_shared_seen_at = now() WHERE id = ${assistantId}`);
      return Ok(undefined);
    } catch {
      return Err("Greška pri obeležavanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

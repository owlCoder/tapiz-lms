import { eq, desc, inArray } from "drizzle-orm";
import type { Db } from "../db/index";
import { Result, Ok, ErrCodeFrom } from "../../shared/result";
import { getAppLogger } from "../logging/appLogger";
import { MessageCode } from "../../shared/errorCode";
import { SheetVersion } from "../../Domain/models/SheetVersion";
import { ISheetVersionBaseRepository } from "../../Domain/repositories/scoresheet/version/ISheetVersionBaseRepository";
import { CreateSheetVersionDto } from "../../Domain/dto/scoresheet/ScoreSheetPayloadDto";
import { sheetVersions, assistants } from "../db/schema";
import { computePatch } from "../utils/jsonPatch";
import { planVersionPrune, reconstructSnapshot, type VersionRow } from "./shared/sheetVersionChain";
import { repoTry } from "./repoTry";
import { insertAndReturn } from "./shared/mysqlWrites";

const ASSISTANT_NAME_COLS = {
  id: assistants.id,
  firstName: assistants.firstName,
  lastName: assistants.lastName,
};
type AssistantName = Pick<typeof assistants.$inferSelect, "id" | "firstName" | "lastName">;

function rowToVersion(row: typeof sheetVersions.$inferSelect, assistant?: AssistantName): SheetVersion {
  const v = Object.assign(new SheetVersion(), row);
  if (assistant) {
    v.createdByName = `${assistant.firstName ?? ""} ${assistant.lastName ?? ""}`.trim();
  }
  return v;
}

export class SheetVersionBaseRepository implements ISheetVersionBaseRepository {
  constructor(private readonly db: Db) {}

  /** Newest first. The version cap keeps this small, so one query beats walking parents one by one. */
  private loadSheetVersions(sheetId: number): Promise<VersionRow[]> {
    return this.db.select().from(sheetVersions)
      .where(eq(sheetVersions.sheet_id, sheetId))
      .orderBy(desc(sheetVersions.createdAt), desc(sheetVersions.id));
  }

  save(data: CreateSheetVersionDto): Promise<Result<SheetVersion>> {
    return repoTry("SheetVersionBaseRepository.save", MessageCode.INTERNAL_ERROR, async () => {
      const versions = await this.loadSheetVersions(data.sheetId);
      const latest = versions[0];
      // A broken chain (parent pruned by an older release) must not block new versions: start a
      // fresh full snapshot instead.
      const latestFull = latest ? reconstructSnapshot(latest, versions) : null;
      const isFullSnapshot = latestFull === null;

      const row = await insertAndReturn(this.db, sheetVersions, {
        label: data.label,
        snapshot: latestFull === null ? data.snapshot : computePatch(latestFull, data.snapshot),
        isFullSnapshot,
        parentVersionId: isFullSnapshot ? null : latest.id,
        sheet_id: data.sheetId,
        assistant_id: data.assistantId,
      });

      const assistantRows = await this.db.select(ASSISTANT_NAME_COLS).from(assistants).where(eq(assistants.id, data.assistantId)).limit(1);
      const v = rowToVersion(row, assistantRows[0]);
      v.snapshot = data.snapshot;
      return v;
    });
  }

  listBySheet(sheetId: number): Promise<Result<SheetVersion[]>> {
    return repoTry("SheetVersionBaseRepository.listBySheet", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ version: sheetVersions, assistant: ASSISTANT_NAME_COLS })
        .from(sheetVersions)
        .leftJoin(assistants, eq(sheetVersions.assistant_id, assistants.id))
        .where(eq(sheetVersions.sheet_id, sheetId))
        .orderBy(desc(sheetVersions.createdAt));
      return rows.map(r => rowToVersion(r.version, r.assistant ?? undefined));
    });
  }

  findById(versionId: number): Promise<Result<SheetVersion | null>> {
    return repoTry("SheetVersionBaseRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ version: sheetVersions, assistant: assistants })
        .from(sheetVersions)
        .leftJoin(assistants, eq(sheetVersions.assistant_id, assistants.id))
        .where(eq(sheetVersions.id, versionId)).limit(1);
      if (!rows[0]) return null;
      const v = rowToVersion(rows[0].version, rows[0].assistant ?? undefined);
      const { version } = rows[0];
      const full = version.isFullSnapshot
        ? (version.snapshot as object)
        : reconstructSnapshot(version, await this.loadSheetVersions(version.sheet_id));
      if (full === null) throw new Error("Parent version not found");
      v.snapshot = full;
      return v;
    });
  }

  async countBySheet(sheetId: number): Promise<number> {
    try {
      const rows = await this.db.select({ id: sheetVersions.id }).from(sheetVersions).where(eq(sheetVersions.sheet_id, sheetId));
      return rows.length;
    } catch {
      return 0;
    }
  }

  async deleteOldestN(sheetId: number, count: number): Promise<Result<void>> {
    if (count <= 0) return Ok(undefined);
    try {
      const versions = await this.loadSheetVersions(sheetId);
      const { rewrites, doomedIds } = planVersionPrune(versions, count);
      if (doomedIds.length === 0) return Ok(undefined);

      // Rewrite survivors whose parent is about to disappear BEFORE deleting it.
      for (const { id, snapshot } of rewrites) {
        await this.db.update(sheetVersions)
          .set({ snapshot, isFullSnapshot: true, parentVersionId: null })
          .where(eq(sheetVersions.id, id));
      }

      await this.db.delete(sheetVersions).where(inArray(sheetVersions.id, doomedIds));
      return Ok(undefined);
    } catch (e) {
      getAppLogger().error("[SheetVersionBaseRepository.deleteOldestN]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }
}

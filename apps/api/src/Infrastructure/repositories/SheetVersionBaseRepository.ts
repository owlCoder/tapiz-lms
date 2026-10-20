import { eq, desc, asc, inArray } from "drizzle-orm";
import type { Db } from "../db/index";
import { Result, Ok, ErrCodeFrom } from "../../shared/result";
import { getAppLogger } from "../logging/appLogger";
import { MessageCode } from "../../shared/errorCode";
import { SheetVersion } from "../../Domain/models/SheetVersion";
import { ISheetVersionBaseRepository } from "../../Domain/repositories/scoresheet/version/ISheetVersionBaseRepository";
import { CreateSheetVersionDto } from "../../Domain/dto/scoresheet/ScoreSheetPayloadDto";
import { sheetVersions, assistants } from "../db/schema";
import { computePatch, applyPatch } from "../utils/jsonPatch";
import type { Operation } from "fast-json-patch";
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

  private async getLatestVersionEntity(sheetId: number): Promise<typeof sheetVersions.$inferSelect | null> {
    const rows = await this.db.select().from(sheetVersions)
      .where(eq(sheetVersions.sheet_id, sheetId)).orderBy(desc(sheetVersions.createdAt)).limit(1);
    return rows[0] ?? null;
  }

  private async reconstructFullSnapshot(version: typeof sheetVersions.$inferSelect): Promise<object> {
    if (version.isFullSnapshot) return version.snapshot as object;
    if (!version.parentVersionId) return version.snapshot as object;
    const parentRows = await this.db.select().from(sheetVersions).where(eq(sheetVersions.id, version.parentVersionId)).limit(1);
    if (!parentRows[0]) throw new Error("Parent version not found");
    const parentFull = await this.reconstructFullSnapshot(parentRows[0]);
    return applyPatch(parentFull, version.snapshot as Operation[]);
  }

  save(data: CreateSheetVersionDto): Promise<Result<SheetVersion>> {
    return repoTry("SheetVersionBaseRepository.save", MessageCode.INTERNAL_ERROR, async () => {
      const latest = await this.getLatestVersionEntity(data.sheetId);
      let parentVersionId: number | undefined;
      let isFullSnapshot = true;
      let storedSnapshot: object | Operation[] = data.snapshot;

      if (latest) {
        const latestFull = await this.reconstructFullSnapshot(latest);
        const patch = computePatch(latestFull, data.snapshot);
        storedSnapshot = patch.length === 0 ? [] : patch;
        parentVersionId = latest.id;
        isFullSnapshot = false;
      }

      const row = await insertAndReturn(this.db, sheetVersions, {
        label: data.label,
        snapshot: storedSnapshot,
        isFullSnapshot,
        parentVersionId: parentVersionId ?? null,
        sheet_id: data.sheetId,
        assistant_id: data.assistantId,
      });

      const assistantRows = await this.db.select(ASSISTANT_NAME_COLS).from(assistants).where(eq(assistants.id, data.assistantId)).limit(1);
      const v = rowToVersion(row, assistantRows[0]);
      v.snapshot = await this.reconstructFullSnapshot(row);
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
      v.snapshot = await this.reconstructFullSnapshot(rows[0].version);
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

  deleteOldest(sheetId: number): Promise<Result<void>> {
    return repoTry("SheetVersionBaseRepository.deleteOldest", MessageCode.INTERNAL_ERROR, async () => {
      const oldest = await this.db.select({ id: sheetVersions.id }).from(sheetVersions)
        .where(eq(sheetVersions.sheet_id, sheetId)).orderBy(asc(sheetVersions.createdAt)).limit(1);
      if (oldest[0]) await this.db.delete(sheetVersions).where(eq(sheetVersions.id, oldest[0].id));
      return;
    });
  }

  async deleteOldestN(sheetId: number, count: number): Promise<Result<void>> {
    if (count <= 0) return Ok(undefined);
    try {
      const oldest = await this.db.select({ id: sheetVersions.id }).from(sheetVersions)
        .where(eq(sheetVersions.sheet_id, sheetId)).orderBy(asc(sheetVersions.createdAt)).limit(count);
      if (oldest.length > 0) {
        const ids = oldest.map(r => r.id);
        await this.db.delete(sheetVersions).where(inArray(sheetVersions.id, ids));
      }
      return Ok(undefined);
    } catch (e) {
      getAppLogger().error("[SheetVersionBaseRepository.deleteOldestN]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }
}

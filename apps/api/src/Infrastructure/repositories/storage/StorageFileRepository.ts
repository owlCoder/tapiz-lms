import { and, desc, eq, like, lt, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { storageFiles, storageObjects } from "../../db/schema";
import { MessageCode } from "../../../shared/errorCode";
import type { Result } from "../../../shared/result";
import type { StorageFileRecord, StorageFileWithObject } from "../../../Domain/dto/storage/storageDtos";
import type {
  IStorageFileRepository, NewStorageFile, NewStorageObject, StorageFileListQuery,
} from "../../../Domain/repositories/storage/IStorageFileRepository";
import { repoTry } from "../repoTry";
import { likePrefix, pageCursor, readPageCursor } from "./storageQueries";

type DbTransaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

function toRecord(row: typeof storageFiles.$inferSelect): StorageFileRecord {
  const { objectId: _objectId, updatedAt: _updatedAt, visibility, ...file } = row;
  return { ...file, visibility: visibility as StorageFileRecord["visibility"] };
}

export class StorageFileRepository implements IStorageFileRepository {
  constructor(private readonly db: Db) {}

  findById(fileId: string): Promise<Result<StorageFileWithObject | null>> {
    return repoTry("StorageFileRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .select({ file: storageFiles, storageKey: storageObjects.storageKey, sha256: storageObjects.sha256 })
        .from(storageFiles)
        .innerJoin(storageObjects, eq(storageFiles.objectId, storageObjects.id))
        .where(eq(storageFiles.id, fileId))
        .limit(1);
      return row ? { ...toRecord(row.file), storageKey: row.storageKey, sha256: row.sha256 } : null;
    });
  }

  objectExists(sha256: string): Promise<Result<boolean>> {
    return repoTry("StorageFileRepository.objectExists", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ id: storageObjects.id }).from(storageObjects)
        .where(eq(storageObjects.sha256, sha256)).limit(1);
      return rows.length > 0;
    });
  }

  addToExistingObject(sha256: string, file: NewStorageFile): Promise<Result<boolean>> {
    return repoTry("StorageFileRepository.addToExistingObject", MessageCode.INTERNAL_ERROR, () =>
      this.db.transaction(async (tx) => {
        const [object] = await tx.select({ id: storageObjects.id }).from(storageObjects)
          .where(eq(storageObjects.sha256, sha256)).for("update");
        if (!object) return false;
        await tx.update(storageObjects).set({ refCount: sql`${storageObjects.refCount} + 1` })
          .where(eq(storageObjects.id, object.id));
        await this.insertFile(tx, object.id, file);
        return true;
      }));
  }

  addWithObject(object: NewStorageObject, file: NewStorageFile): Promise<Result<boolean>> {
    return repoTry("StorageFileRepository.addWithObject", MessageCode.INTERNAL_ERROR, () =>
      this.db.transaction(async (tx) => {
        // The unique sha256 makes a concurrent upload of the same content count up instead.
        await tx.insert(storageObjects)
          .values({ ...object, refCount: 1, createdAt: new Date() })
          .onDuplicateKeyUpdate({ set: { refCount: sql`${storageObjects.refCount} + 1` } });
        const [stored] = await tx.select({ id: storageObjects.id }).from(storageObjects)
          .where(eq(storageObjects.sha256, object.sha256)).for("update");
        if (!stored) throw new Error("Stored object could not be read back");
        await this.insertFile(tx, stored.id, file);
        return stored.id === object.id;
      }));
  }

  private async insertFile(tx: DbTransaction, objectId: string, file: NewStorageFile): Promise<void> {
    // Set here rather than by the column default: the list cursor carries milliseconds only.
    const now = new Date();
    await tx.insert(storageFiles).values({ ...file, objectId, createdAt: now, updatedAt: now });
  }

  list(query: StorageFileListQuery): Promise<Result<{ items: StorageFileRecord[]; nextCursor: string | null }>> {
    return repoTry("StorageFileRepository.list", MessageCode.INTERNAL_ERROR, async () => {
      const after = readPageCursor(query.cursor);
      const rows = await this.db.select().from(storageFiles)
        .where(and(
          query.descendants
            ? or(eq(storageFiles.scope, query.scope), like(storageFiles.scope, likePrefix(`${query.scope}/`)))
            : eq(storageFiles.scope, query.scope),
          query.folderPrefix ? like(storageFiles.folderPath, likePrefix(query.folderPrefix)) : undefined,
          after
            ? or(lt(storageFiles.createdAt, after.at), and(eq(storageFiles.createdAt, after.at), lt(storageFiles.id, after.id)))
            : undefined,
        ))
        .orderBy(desc(storageFiles.createdAt), desc(storageFiles.id))
        .limit(query.limit + 1);
      const items = rows.slice(0, query.limit);
      const last = items[items.length - 1];
      return {
        items: items.map(toRecord),
        nextCursor: rows.length > query.limit && last ? pageCursor(last.createdAt, last.id) : null,
      };
    });
  }

  updateFolderPath(fileId: string, folderPath: string): Promise<Result<void>> {
    return repoTry("StorageFileRepository.updateFolderPath", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(storageFiles).set({ folderPath, updatedAt: new Date() }).where(eq(storageFiles.id, fileId));
    });
  }

  delete(fileId: string): Promise<Result<{ orphanedKey: string | null }>> {
    return repoTry("StorageFileRepository.delete", MessageCode.INTERNAL_ERROR, () =>
      this.db.transaction(async (tx) => {
        const [file] = await tx.select({ objectId: storageFiles.objectId }).from(storageFiles)
          .where(eq(storageFiles.id, fileId)).for("update");
        if (!file) return { orphanedKey: null };
        await tx.delete(storageFiles).where(eq(storageFiles.id, fileId));
        const [object] = await tx.select().from(storageObjects).where(eq(storageObjects.id, file.objectId)).for("update");
        if (!object) return { orphanedKey: null };
        if (object.refCount > 1) {
          await tx.update(storageObjects).set({ refCount: object.refCount - 1 }).where(eq(storageObjects.id, object.id));
          return { orphanedKey: null };
        }
        await tx.delete(storageObjects).where(eq(storageObjects.id, object.id));
        return { orphanedKey: object.storageKey };
      }));
  }
}

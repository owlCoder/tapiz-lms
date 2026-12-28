import type { StorageFileRecord, StorageFileWithObject } from "../../dto/storage/storageDtos";
import type { Result } from "../../../shared/result";

export interface NewStorageFile {
  id: string;
  scope: string;
  folderPath: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  visibility: "private" | "public";
  createdBy: string;
}

export interface NewStorageObject {
  id: string;
  sha256: string;
  storageKey: string;
  sizeBytes: number;
}

export interface StorageFileListQuery {
  scope: string;
  descendants: boolean;
  folderPrefix?: string;
  cursor?: string;
  limit: number;
}

export interface IStorageFileRepository {
  findById(fileId: string): Promise<Result<StorageFileWithObject | null>>;
  objectExists(sha256: string): Promise<Result<boolean>>;
  /** Adds a file that shares an already stored object. `false` when that object is gone. */
  addToExistingObject(sha256: string, file: NewStorageFile): Promise<Result<boolean>>;
  /**
   * Adds a file and the object just uploaded for it. `false` when an object with the same content
   * appeared meanwhile: the file then shares that one and the new upload is surplus.
   */
  addWithObject(object: NewStorageObject, file: NewStorageFile): Promise<Result<boolean>>;
  list(query: StorageFileListQuery): Promise<Result<{ items: StorageFileRecord[]; nextCursor: string | null }>>;
  updateFolderPath(fileId: string, folderPath: string): Promise<Result<void>>;
  /** Deletes the file row. Returns the key of the object when no other file uses it any more. */
  delete(fileId: string): Promise<Result<{ orphanedKey: string | null }>>;
}

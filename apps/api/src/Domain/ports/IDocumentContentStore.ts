import type { TiptapDoc } from "../dto/documents/TiptapContent";

/** Where one saved version of a document body lives in Tapiz Storage. */
export interface StoredDocumentContent {
  fileId: string;
  scope: string;
  bytes: number;
}

export interface StoredDocumentContentItem {
  fileId: string;
  createdAt: Date;
}

/**
 * Object storage for document bodies. Every save writes a NEW object, so the database pointer swap
 * is the commit point and an interrupted save never leaves a half-written body behind.
 */
export interface IDocumentContentStore {
  /** False when no storage service is configured; bodies then stay inline in the documents row. */
  readonly enabled: boolean;
  put(params: { subjectId: number; documentId: number; version: number; content: TiptapDoc; actor: string }): Promise<StoredDocumentContent>;
  get(scope: string, fileId: string): Promise<TiptapDoc>;
  delete(scope: string, fileId: string): Promise<void>;
  /** One page of every body object under the LMS storage root (all subjects, deleted ones included), newest first. */
  listAll(cursor?: string): Promise<{ items: StoredDocumentContentItem[]; nextCursor: string | null }>;
  /** Deletes by the LMS root scope, for objects whose subject may no longer exist. */
  deleteAnywhere(fileId: string): Promise<void>;
}

import type { FolderNodeDto } from "./DocumentFolderDto";
import type { DocumentNodeDto } from "./DocumentDto";

/** Subject document tree, split into the caller's own items and items shared with them. */
export interface DocumentTreeDto {
  subjectId: number;
  mine: {
    folders: FolderNodeDto[];
    documents: DocumentNodeDto[];
  };
  shared: {
    folders: FolderNodeDto[];
    documents: DocumentNodeDto[];
  };
}

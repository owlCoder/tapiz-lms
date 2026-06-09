import type { FolderNodeDto } from "./DocumentFolderDto";
import type { DocumentNodeDto } from "./DocumentDto";

export interface DocumentTreeBucket {
  folders: FolderNodeDto[];
  documents: DocumentNodeDto[];
}

export interface DocumentTreeDto {
  subjectId: number;
  mine: DocumentTreeBucket;
  shared: DocumentTreeBucket;
}

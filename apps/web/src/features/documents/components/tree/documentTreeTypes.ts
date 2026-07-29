import type { DocumentNodeDto } from "../../models/DocumentDto";
import type { FolderNodeDto } from "../../models/DocumentFolderDto";

export interface DocumentTreeActions {
  onSelect: (documentId: number) => void;
  onCreateDocumentInFolder?: (folder: FolderNodeDto) => void;
  onShareDocument?: (doc: DocumentNodeDto) => void;
  onDownloadDocumentPdf?: (doc: DocumentNodeDto) => void;
  onRenameDocument?: (doc: DocumentNodeDto) => void;
  onDuplicateDocument?: (doc: DocumentNodeDto) => void;
  /** Saves the document as a reusable template for the caller's faculty. */
  onSaveAsTemplate?: (doc: DocumentNodeDto) => void;
  onDeleteDocument?: (doc: DocumentNodeDto) => void;
  onMoveDocument?: (doc: DocumentNodeDto, targetFolder: FolderNodeDto) => void;
  onMoveDocumentToRoot?: (doc: DocumentNodeDto) => void;
  onMoveFolder?: (folder: FolderNodeDto, targetFolder: FolderNodeDto | null) => void;
  onShareFolder?: (folder: FolderNodeDto) => void;
  onRenameFolder?: (folder: FolderNodeDto) => void;
  onDeleteFolder?: (folder: FolderNodeDto) => void;
}

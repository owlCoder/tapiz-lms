import type { ChangeEvent, RefObject } from "react";
import type { PostAttachmentDto } from "../../models/PostAttachmentDto";
import type { PostDetailDto } from "../../models/PostDetailDto";

export interface PostEditorModalProps {
  subjectId: number;
  post?: PostDetailDto | null;
  /** Controls the SidePanel open/close (drives the slide animation). Defaults to true. */
  isOpen?: boolean;
  onClose: () => void;
}

export interface PostEditorModalManager {
  isEdit: boolean;
  title: string;
  content: string;
  isPublished: boolean;
  attachments: PostAttachmentDto[];
  pendingFiles: File[];
  uploadingFile: boolean;
  deletingId: number | null;
  error: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  savePending: boolean;
  setTitle: (value: string) => void;
  setContent: (value: string) => void;
  setIsPublished: (value: boolean) => void;
  setError: (value: string | null) => void;
  handleFileSelect: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleDeleteAttachment: (attachmentId: number) => Promise<void>;
  handleDownload: (attachmentId: number) => Promise<void>;
  removePendingFile: (index: number) => void;
  openFilePicker: () => void;
  handleSave: () => void;
}


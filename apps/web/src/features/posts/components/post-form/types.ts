import type { ChangeEvent, RefObject } from "react";
import type { PostAttachmentDto } from "../../models/PostAttachmentDto";
import type { PostDetailDto } from "../../models/PostDetailDto";

export interface PostFormProps {
  subjectId: number;
  post?: PostDetailDto | null;
  onDone: () => void;
  onCancel: () => void;
  invalidateKey: readonly unknown[];
  inline?: boolean;
}

export interface PostFormManager {
  isEdit: boolean;
  title: string;
  setTitle: (value: string) => void;
  content: string;
  setContent: (value: string) => void;
  isPublished: boolean;
  setIsPublished: (value: boolean) => void;
  attachments: PostAttachmentDto[];
  pendingFiles: File[];
  uploadingFile: boolean;
  deletingId: number | null;
  error: string | null;
  setError: (value: string | null) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  savePending: boolean;
  handleFileSelect: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleDeleteAttachment: (attachmentId: number) => Promise<void>;
  handleDownload: (attachmentId: number) => Promise<void>;
  removePendingFile: (index: number) => void;
  openFilePicker: () => void;
  handleSave: () => void;
}


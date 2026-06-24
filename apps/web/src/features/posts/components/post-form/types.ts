import type { ChangeEvent, RefObject } from "react";
import type { PostAttachmentDto } from "../../models/PostAttachmentDto";
import type { PostDetailDto } from "../../models/PostDetailDto";

export interface PostFormProps {
  subjectId: number;
  post?: PostDetailDto | null;
  /** Controls the SidePanel open/close (drives the slide animation). Defaults to true. */
  isOpen?: boolean;
  onDone: () => void;
  onCancel: () => void;
  invalidateKey: readonly unknown[];
}

export interface PostFormManager {
  isEdit: boolean;
  title: string;
  setTitle: (value: string) => void;
  content: string;
  setContent: (value: string) => void;
  isPublished: boolean;
  setIsPublished: (value: boolean) => void;
  showSchedule: boolean;
  setShowSchedule: (value: boolean) => void;
  publishAt: string;
  setPublishAt: (value: string) => void;
  expiresAt: string;
  setExpiresAt: (value: string) => void;
  notifyOnPublish: boolean;
  setNotifyOnPublish: (value: boolean) => void;
  publishToAllGroups: boolean;
  setPublishToAllGroups: (value: boolean) => void;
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
  clearSchedule: () => void;
  handleSave: () => void;
}

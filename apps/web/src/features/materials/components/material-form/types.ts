import type { MaterialAttachmentDto } from "../../models/MaterialAttachmentDto";
import type { MaterialDetailDto } from "../../models/MaterialDetailDto";

export interface MaterialFormProps {
  subjectId: number;
  material?: MaterialDetailDto | null;
  onDone: () => void;
  onCancel: () => void;
  invalidateKey: readonly unknown[];
  folderSuggestions?: string[];
}

export interface MaterialFormManager {
  isEdit: boolean;
  title: string;
  setTitle: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  folder: string;
  setFolder: (value: string) => void;
  showSchedule: boolean;
  setShowSchedule: (value: boolean) => void;
  publishAt: string;
  setPublishAt: (value: string) => void;
  expiresAt: string;
  setExpiresAt: (value: string) => void;
  notifyOnPublish: boolean;
  setNotifyOnPublish: (value: boolean) => void;
  attachments: MaterialAttachmentDto[];
  pendingFiles: File[];
  uploadingFile: boolean;
  deletingId: number | null;
  error: string | null;
  setError: (value: string | null) => void;
  savePending: boolean;
  addFiles: (files: File[]) => Promise<void>;
  handleDeleteAttachment: (attachmentId: number) => Promise<void>;
  handleDownload: (attachmentId: number) => Promise<void>;
  removePendingFile: (index: number) => void;
  clearSchedule: () => void;
  handleSave: () => void;
}

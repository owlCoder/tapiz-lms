import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BaseModal } from "../../../shared/components/ui/modals/BaseModal";
import { PostEditor } from "./PostEditor";
import { PostAttachmentList } from "./PostAttachmentList";
import { Button } from "../../../shared/components/ui/forms/Button";
import * as Icon from "../../../shared/components/icons";
import { qk } from "../../../shared/queryKeys";
import { postService } from "../services/postService";
import type { PostDetailDto } from "../models/PostDetailDto";
import type { PostAttachmentDto } from "../models/PostAttachmentDto";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
]);

const ALLOWED_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt";

interface PostEditorModalProps {
  subjectId: number;
  post?: PostDetailDto | null;
  onClose: () => void;
}

export function PostEditorModal({ subjectId, post, onClose }: PostEditorModalProps) {
  const { t } = useTranslation("subjects");
  const qc = useQueryClient();
  const isEdit = post != null;

  const [title, setTitle]             = useState(post?.title ?? "");
  const [content, setContent]         = useState(post?.content ?? "");
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? false);

  // Existing attachments (edit mode)
  const [attachments, setAttachments] = useState<PostAttachmentDto[]>(post?.attachments ?? []);
  const [deletingId, setDeletingId]   = useState<number | null>(null);

  // Pending files queued before save (create mode) or uploaded immediately (edit mode)
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error("Naslov je obavezan");
      if (!content.trim() || content === "{}") throw new Error("Sadržaj je obavezan");

      if (isEdit) {
        await postService.update(post.id, { title, content, isPublished });
      } else {
        const res = await postService.create(subjectId, { title, content, isPublished });
        const newPostId = res.data.id;
        for (const file of pendingFiles) {
          await postService.uploadAttachment(newPostId, file);
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.postsBySubject(subjectId) });
      if (isEdit) qc.invalidateQueries({ queryKey: qk.post(post.id) });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setError(t("posts.allowedFormats"));
      return;
    }

    if (isEdit) {
      setUploadingFile(true);
      setError(null);
      try {
        const res = await postService.uploadAttachment(post.id, file);
        setAttachments(prev => [...prev, res.data]);
        qc.invalidateQueries({ queryKey: qk.post(post.id) });
      } catch {
        setError(t("posts.uploadError"));
      } finally {
        setUploadingFile(false);
      }
    } else {
      setError(null);
      setPendingFiles(prev => [...prev, file]);
    }
  };

  const handleDeleteAttachment = async (attachmentId: number) => {
    if (!isEdit) return;
    setDeletingId(attachmentId);
    try {
      await postService.deleteAttachment(post.id, attachmentId);
      setAttachments(prev => prev.filter(a => a.id !== attachmentId));
      qc.invalidateQueries({ queryKey: qk.post(post.id) });
    } catch {
      setError(t("posts.deleteFileError"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await postService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch {
      setError(t("posts.downloadError"));
    }
  };

  const removePendingFile = (index: number) => {
    setPendingFiles(prev => prev.filter((_, i) => i !== index));
  };

  const hasAttachments = isEdit ? attachments.length > 0 : pendingFiles.length > 0;

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={isEdit ? t("posts.editModalTitle") : t("posts.newModalTitle")}
      subtitle={isEdit ? "IZMENA" : "KREIRANJE"}
      icon={<Icon.Edit size={18} />}
      size="xl"
      xShown
    >
      <div className="flex flex-col gap-4">
        {/* Title */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
            {t("posts.titleLabel")} *
          </label>
          <input
            type="text"
            value={title}
            onChange={e => { setTitle(e.target.value); setError(null); }}
            placeholder={t("posts.titlePlaceholder")}
            className="px-3 py-2 text-sm w-full"
            style={{
              background: "var(--color-ink-300)",
              border: "1px solid var(--color-border-hi)",
              color: "var(--color-txt-1)",
              outline: "none",
            }}
            onFocus={e => (e.currentTarget.style.borderColor = "var(--color-primary-300)")}
            onBlur={e => (e.currentTarget.style.borderColor = "var(--color-border-hi)")}
          />
        </div>

        {/* Content editor */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
            {t("posts.contentLabel")} *
          </label>
          <PostEditor content={content} onChange={setContent} />
        </div>

        {/* Attachments */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
              {t("posts.attachmentsLabel")}
            </label>
            <Button
              variant="muted-primary"
              size="xs"
              icon={uploadingFile ? undefined : <Icon.Plus size={12} />}
              loading={uploadingFile}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadingFile ? t("posts.uploading") : t("posts.addFile")}
            </Button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept={ALLOWED_ACCEPT}
            className="hidden"
            onChange={handleFileSelect}
          />

          {isEdit ? (
            hasAttachments ? (
              <PostAttachmentList
                attachments={attachments}
                onDownload={handleDownload}
                onDelete={handleDeleteAttachment}
                deletingId={deletingId}
              />
            ) : (
              <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>{t("posts.noAttachments")}</p>
            )
          ) : (
            pendingFiles.length > 0 ? (
              <div className="flex flex-col gap-1">
                {pendingFiles.map((file, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-2.5 py-1.5 text-xs"
                    style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon.FileText size={12} style={{ color: "var(--color-primary-300)", flexShrink: 0 }} />
                      <span className="truncate" style={{ color: "var(--color-txt-2)" }}>{file.name}</span>
                      <span style={{ color: "var(--color-txt-4)", whiteSpace: "nowrap" }}>
                        {(file.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePendingFile(i)}
                      style={{ color: "var(--color-txt-4)" }}
                      className="ml-2 shrink-0 hover:text-(--color-danger)"
                    >
                      <Icon.X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>{t("posts.noAttachments")}</p>
            )
          )}
        </div>

        {/* Publish toggle */}
        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <div
            className="w-9 h-5 relative transition-colors"
            style={{
              background: isPublished ? "var(--color-good)" : "var(--color-border-hi)",
              border: "1px solid var(--color-border-hi)",
            }}
            onClick={() => setIsPublished(p => !p)}
          >
            <div
              className="absolute top-0.5 w-4 h-4 transition-transform"
              style={{
                background: "var(--color-ink-300)",
                transform: isPublished ? "translateX(16px)" : "translateX(2px)",
              }}
            />
          </div>
          <span className="text-sm" style={{ color: "var(--color-txt-2)" }}>
            {isPublished ? t("posts.visibleToStudents") : t("posts.draftNotVisible")}
          </span>
        </label>

        {/* Error */}
        {error && (
          <p className="text-xs" style={{ color: "var(--color-danger, #f87171)" }}>
            {error}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-2" style={{ borderTop: "1px solid var(--color-border)" }}>
          <Button variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={onClose}>
            {t("posts.cancel")}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Icon.Check size={13} />}
            loading={saveMutation.isPending}
            onClick={() => { setError(null); saveMutation.mutate(); }}
          >
            {isEdit ? t("posts.saveChanges") : t("posts.createPost")}
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}

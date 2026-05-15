import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PostEditor } from "./PostEditor";
import { PostAttachmentList } from "./PostAttachmentList";
import { Button } from "../ui/forms/Button";
import * as Icon from "../icons";
import { postService } from "../../services/postService";
import type { PostDetailDto } from "../../models/posts/PostDetailDto";
import type { PostAttachmentDto } from "../../models/posts/PostAttachmentDto";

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

interface PostFormProps {
  subjectId: number;
  post?: PostDetailDto | null;
  onDone: () => void;
  onCancel: () => void;
  invalidateKey: unknown[];
  inline?: boolean; // renders without outer border/background — for embedding inside a list row
}

export function PostForm({ subjectId, post, onDone, onCancel, invalidateKey, inline = false }: PostFormProps) {
  const qc    = useQueryClient();
  const isEdit = post != null;

  const [title, setTitle]             = useState(post?.title ?? "");
  const [content, setContent]         = useState(post?.content ?? "");
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? false);
  const [attachments, setAttachments] = useState<PostAttachmentDto[]>(post?.attachments ?? []);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [deletingId, setDeletingId]   = useState<number | null>(null);
  const [error, setError]             = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!title.trim())   throw new Error("Naslov je obavezan");
      if (!content.trim() || content === "{}") throw new Error("Sadržaj je obavezan");
      if (isEdit) {
        await postService.update(post.id, { title, content, isPublished });
      } else {
        await postService.create(subjectId, { title, content, isPublished });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invalidateKey });
      onDone();
    },
    onError: (e: Error) => setError(e.message),
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isEdit) return;
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setError("Dozvoljeni formati: PDF, DOC/DOCX, PPT/PPTX, ZIP, TXT");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setUploadingFile(true);
    setError(null);
    try {
      const res = await postService.uploadAttachment(post.id, file);
      setAttachments(prev => [...prev, res.data]);
      qc.invalidateQueries({ queryKey: invalidateKey });
    } catch {
      setError("Greška pri upload-u fajla");
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteAttachment = async (attachmentId: number) => {
    if (!isEdit) return;
    setDeletingId(attachmentId);
    try {
      await postService.deleteAttachment(post.id, attachmentId);
      setAttachments(prev => prev.filter(a => a.id !== attachmentId));
    } catch {
      setError("Greška pri brisanju fajla");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await postService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch {
      setError("Greška pri preuzimanju fajla");
    }
  };

  const wrapStyle = inline
    ? { borderTop: "1px solid var(--color-border)", background: "var(--color-ink-300)" }
    : { background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" };

  return (
    <div className="flex flex-col gap-4 p-4" style={wrapStyle}>
      {/* Header — only shown in standalone mode */}
      {!inline && (
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center w-9 h-9 shrink-0"
            style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
          >
            <Icon.FileText size={16} style={{ color: "var(--color-primary-300)" }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
              {isEdit ? "Izmena objave" : "Nova objava"}
            </p>
            <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
              {isEdit ? "IZMENA" : "KREIRANJE"}
            </p>
          </div>
        </div>
      )}

      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
          Naslov *
        </label>
        <input
          type="text"
          value={title}
          onChange={e => { setTitle(e.target.value); setError(null); }}
          placeholder="Unesite naslov objave"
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

      {/* Content */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
          Sadržaj *
        </label>
        <PostEditor content={content} onChange={setContent} />
      </div>

      {/* Attachments — only for existing posts */}
      {isEdit && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
              Priloženi fajlovi
            </label>
            <Button
              variant="muted-primary"
              size="xs"
              icon={uploadingFile ? undefined : <Icon.Plus size={12} />}
              loading={uploadingFile}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadingFile ? "Slanje..." : "Dodaj fajl"}
            </Button>
          </div>
          <input ref={fileInputRef} type="file" accept={ALLOWED_ACCEPT} className="hidden" onChange={handleFileUpload} />
          {attachments.length > 0 ? (
            <PostAttachmentList
              attachments={attachments}
              onDownload={handleDownload}
              onDelete={handleDeleteAttachment}
              deletingId={deletingId}
            />
          ) : (
            <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>Nema priloženih fajlova.</p>
          )}
        </div>
      )}

      {!isEdit && (
        <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>
          Fajlove možete dodati nakon kreiranja objave.
        </p>
      )}

      {/* Publish toggle */}
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <div
          className="w-9 h-5 relative transition-colors"
          style={{
            background: isPublished ? "var(--color-primary-300)" : "var(--color-border-hi)",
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
          {isPublished ? "Vidljivo studentima" : "Nacrt (nije vidljivo studentima)"}
        </span>
      </label>

      {error && (
        <p className="text-xs" style={{ color: "var(--color-danger, #f87171)" }}>{error}</p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1" style={{ borderTop: "1px solid var(--color-border)" }}>
        <Button
          variant="primary"
          size="sm"
          loading={saveMutation.isPending}
          onClick={() => { setError(null); saveMutation.mutate(); }}
        >
          {isEdit ? "Sačuvaj izmene" : "Kreiraj objavu"}
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={saveMutation.isPending}>
          Odustani
        </Button>
      </div>
    </div>
  );
}

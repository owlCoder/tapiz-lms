import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MaterialAttachmentList } from "./MaterialAttachmentList";
import { Button } from "../../../shared/components/ui/forms/Button";
import { FormError } from "../../../shared/components/ui/feedback/FormError";
import * as Icon from "../../../shared/components/icons";
import { materialService } from "../services/materialService";
import type { MaterialDetailDto } from "../models/MaterialDetailDto";
import type { MaterialAttachmentDto } from "../models/MaterialAttachmentDto";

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

interface MaterialFormProps {
  subjectId: number;
  material?: MaterialDetailDto | null;
  onDone: () => void;
  onCancel: () => void;
  invalidateKey: readonly unknown[];
  inline?: boolean;
  folderSuggestions?: string[];
}

export function MaterialForm({ subjectId, material, onDone, onCancel, invalidateKey, inline = false, folderSuggestions = [] }: MaterialFormProps) {
  const { t } = useTranslation("subjects");
  const qc     = useQueryClient();
  const isEdit = material != null;

  const [title, setTitle]           = useState(material?.title ?? "");
  const [description, setDescription] = useState(material?.description ?? "");
  const [folder, setFolder]         = useState(material?.folder ?? "");
  const [attachments, setAttachments] = useState<MaterialAttachmentDto[]>(material?.attachments ?? []);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError]           = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error("Naslov je obavezan");
      if (isEdit) {
        await materialService.update(material.id, { title, description, folder });
      } else {
        const res = await materialService.create(subjectId, { title, description, folder });
        const newId = res.data.id;
        for (const file of pendingFiles) {
          await materialService.uploadAttachment(newId, file);
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invalidateKey });
      onDone();
    },
    onError: (e: Error) => setError(e.message),
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setError("Dozvoljeni formati: PDF, DOC/DOCX, PPT/PPTX, ZIP, TXT");
      return;
    }

    if (isEdit) {
      setUploadingFile(true);
      setError(null);
      try {
        const res = await materialService.uploadAttachment(material.id, file);
        setAttachments(prev => [...prev, res.data]);
        qc.invalidateQueries({ queryKey: invalidateKey });
      } catch {
        setError(t("materials.uploadError"));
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
      await materialService.deleteAttachment(material.id, attachmentId);
      setAttachments(prev => prev.filter(a => a.id !== attachmentId));
    } catch {
      setError(t("materials.deleteFileError"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await materialService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch {
      setError(t("materials.downloadError"));
    }
  };

  const wrapStyle = inline
    ? { borderTop: "1px solid var(--color-border)", background: "var(--color-ink-300)" }
    : { background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" };

  return (
    <div className="flex flex-col gap-4 p-4" style={wrapStyle}>
      {!inline && (
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center w-9 h-9 shrink-0"
            style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
          >
            <Icon.Layers size={16} style={{ color: "var(--color-primary-300)" }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
              {isEdit ? t("materials.formTitleEdit") : t("materials.formTitleNew")}
            </p>
            <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
              {isEdit ? t("materials.saveChanges") : t("materials.createMaterial")}
            </p>
          </div>
        </div>
      )}

      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
          {t("materials.labelTitle")} *
        </label>
        <input
          type="text"
          value={title}
          onChange={e => { setTitle(e.target.value); setError(null); }}
          placeholder={t("materials.titlePlaceholder")}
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

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
          {t("materials.labelDesc")}
        </label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder={t("materials.descPlaceholder")}
          rows={2}
          className="px-3 py-2 text-sm w-full resize-none"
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

      {/* Folder */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
          {t("materials.labelFolder")}
        </label>
        <input
          type="text"
          list="folder-suggestions"
          value={folder}
          onChange={e => setFolder(e.target.value)}
          placeholder={t("materials.tagsPlaceholder")}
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
        {folderSuggestions.length > 0 && (
          <datalist id="folder-suggestions">
            {folderSuggestions.map(f => <option key={f} value={f} />)}
          </datalist>
        )}
      </div>

      {/* Attachments */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
            {t("materials.labelFiles")}
          </label>
          <Button
            variant="muted-primary"
            size="xs"
            icon={uploadingFile ? undefined : <Icon.Plus size={12} />}
            loading={uploadingFile}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadingFile ? t("materials.uploading") : t("materials.addFile")}
          </Button>
        </div>
        <input ref={fileInputRef} type="file" accept={ALLOWED_ACCEPT} className="hidden" onChange={handleFileSelect} />

        {isEdit ? (
          attachments.length > 0 ? (
            <MaterialAttachmentList
              attachments={attachments}
              onDownload={handleDownload}
              onDelete={handleDeleteAttachment}
              deletingId={deletingId}
            />
          ) : (
            <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>{t("materials.noFiles")}</p>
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
                    onClick={() => setPendingFiles(prev => prev.filter((_, j) => j !== i))}
                    className="ml-2 shrink-0"
                    style={{ color: "var(--color-txt-4)" }}
                  >
                    <Icon.X size={12} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>{t("materials.noFiles")}</p>
          )
        )}
      </div>

      <FormError message={error} />

      {/* Actions */}
      <div className="flex items-center gap-2 pt-3" style={{ borderTop: "1px solid var(--color-border)" }}>
        <Button
          variant="primary"
          size="sm"
          icon={<Icon.Check size={13} />}
          loading={saveMutation.isPending}
          onClick={() => { setError(null); saveMutation.mutate(); }}
        >
          {isEdit ? t("materials.saveChanges") : t("materials.createMaterial")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<Icon.X size={13} />}
          onClick={onCancel}
          disabled={saveMutation.isPending}
        >
          Odustani
        </Button>
      </div>
    </div>
  );
}

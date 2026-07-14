import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { materialService } from "@tapizlabs/sdk/materials";
import { draftService } from "@tapizlabs/sdk/drafts";
import { startSpan } from "@tapizlabs/telemetry";
import { useDraftAutosave } from "../../../drafts/useDraftAutosave";
import { ALLOWED_MIME_TYPES } from "./constants";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../../utils/date";
import type { MaterialFormManager, MaterialFormProps } from "./types";
import type { MaterialAttachmentDto } from "../../models/MaterialAttachmentDto";

export function useMaterialFormManager({
  subjectId,
  material,
  onDone,
  invalidateKey,
}: Pick<MaterialFormProps, "subjectId" | "material" | "onDone" | "invalidateKey">): MaterialFormManager {
  const { t } = useTranslation("subjects");
  const queryClient = useQueryClient();
  const isEdit = material != null;

  const [title, setTitle] = useState(material?.title ?? "");
  const [description, setDescription] = useState(material?.description ?? "");
  const [folder, setFolder] = useState(material?.folder ?? "");
  const [showSchedule, setShowSchedule] = useState(true);
  const [scheduleCleared, setScheduleCleared] = useState(false);
  const [publishAt, setPublishAtState] = useState(isoToLocalDatetimeInput(material?.publishAt));
  const [expiresAt, setExpiresAtState] = useState(isoToLocalDatetimeInput(material?.expiresAt));
  const [notifyOnPublish, setNotifyOnPublish] = useState(material?.notifyOnPublish ?? false);
  const [attachments, setAttachments] = useState<MaterialAttachmentDto[]>(material?.attachments ?? []);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useDraftAutosave({
    entityType: "material",
    subjectId,
    entityId:  material?.id ?? null,
    title,
    content:   description,
    enabled:   true,
  });

  const saveMutation = useMutation({
    mutationFn: async () => startSpan("material-save", async () => {
      if (!title.trim()) throw new Error("Naslov je obavezan");
      if (publishAt && expiresAt && new Date(expiresAt) <= new Date(publishAt)) {
        throw new Error("Datum isteka mora biti posle datuma objave");
      }

      const scheduleFields = scheduleCleared ? {
        publishAt:       null,
        expiresAt:       null,
        notifyOnPublish: false,
      } : showSchedule ? {
        publishAt:       localDatetimeToIso(publishAt),
        expiresAt:       localDatetimeToIso(expiresAt),
        notifyOnPublish,
      } : {};

      if (isEdit) {
        await materialService.update(material.id, { title, description, folder, ...scheduleFields });
        draftService.delete("material", material.id).catch(() => undefined);
        return;
      }

      const createRes = await materialService.create(subjectId, { title, description, folder, ...scheduleFields });
      const newId = createRes.data.id;
      for (const file of pendingFiles) {
        await materialService.uploadAttachment(newId, file);
      }
      draftService.delete("material", null).catch(() => undefined);
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invalidateKey });
      onDone();
    },
    onError: (e: Error) => setError(e.message),
  });

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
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
        const uploadRes = await materialService.uploadAttachment(material.id, file);
        setAttachments((prev) => [...prev, uploadRes.data]);
        queryClient.invalidateQueries({ queryKey: invalidateKey });
      } catch {
        setError(t("materials.uploadError"));
      } finally {
        setUploadingFile(false);
      }
      return;
    }

    setError(null);
    setPendingFiles((prev) => [...prev, file]);
  };

  const handleDeleteAttachment = async (attachmentId: number) => {
    if (!isEdit) return;
    setDeletingId(attachmentId);
    try {
      await materialService.deleteAttachment(material.id, attachmentId);
      setAttachments((prev) => prev.filter((item) => item.id !== attachmentId));
    } catch {
      setError(t("materials.deleteFileError"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownload = async (attachmentId: number) => {
    try {
      const urlRes = await materialService.getDownloadUrl(attachmentId);
      if (urlRes.data?.url) window.open(urlRes.data.url, "_blank", "noopener");
    } catch {
      setError(t("materials.downloadError"));
    }
  };

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  const setPublishAt = (value: string) => {
    setScheduleCleared(false);
    setPublishAtState(value);
  };

  const setExpiresAt = (value: string) => {
    setScheduleCleared(false);
    setExpiresAtState(value);
  };

  const clearSchedule = () => {
    setPublishAtState("");
    setExpiresAtState("");
    setNotifyOnPublish(false);
    setScheduleCleared(true);
  };

  return {
    isEdit,
    title,
    setTitle,
    description,
    setDescription,
    folder,
    setFolder,
    showSchedule,
    setShowSchedule,
    publishAt,
    setPublishAt,
    expiresAt,
    setExpiresAt,
    notifyOnPublish,
    setNotifyOnPublish,
    attachments,
    pendingFiles,
    uploadingFile,
    deletingId,
    error,
    setError,
    fileInputRef,
    savePending: saveMutation.isPending,
    handleFileSelect,
    handleDeleteAttachment,
    handleDownload,
    removePendingFile,
    openFilePicker: () => fileInputRef.current?.click(),
    clearSchedule,
    handleSave: () => {
      setError(null);
      saveMutation.mutate();
    },
  };
}

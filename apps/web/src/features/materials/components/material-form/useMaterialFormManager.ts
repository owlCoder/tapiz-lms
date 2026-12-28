import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { materialService } from "@stative/sdk/materials";
import { draftService } from "@stative/sdk/drafts";
import { useToast } from "../../../../shared/hooks/useToast";
import { useStorageErrorText } from "../../../../shared/hooks/useStorageErrorText";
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
  const { showToast } = useToast();
  const storageErrorText = useStorageErrorText();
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

  useDraftAutosave({
    entityType: "material",
    subjectId,
    entityId:  material?.id ?? null,
    title,
    content:   description,
    enabled:   true,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error(t("materials.titleRequired"));
      if (publishAt && expiresAt && new Date(expiresAt) <= new Date(publishAt)) {
        throw new Error(t("materials.expiryBeforePublish"));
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
      // The material exists from here on: keeping the dialog open would create it again on retry.
      try {
        for (const file of pendingFiles) {
          await materialService.uploadAttachment(newId, file);
        }
      } catch (e) {
        // The reason goes after the fact that the material itself was saved.
        const reason = await storageErrorText(e, "");
        showToast([t("materialsPage.fileNotUploaded"), reason].filter(Boolean).join(" "), false);
      }
      draftService.delete("material", null).catch(() => undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invalidateKey });
      onDone();
    },
    onError: (e: Error) => setError(e.message),
  });

  const addFiles = async (files: File[]) => {
    const allowed = files.filter((file) => ALLOWED_MIME_TYPES.has(file.type));
    setError(allowed.length < files.length ? t("materials.allowedFormats") : null);
    if (!allowed.length) return;

    if (!isEdit) {
      setPendingFiles((prev) => [...prev, ...allowed]);
      return;
    }

    setUploadingFile(true);
    try {
      for (const file of allowed) {
        const uploaded = await materialService.uploadAttachment(material.id, file);
        setAttachments((prev) => [...prev, uploaded.data]);
      }
    } catch (e) {
      setError(await storageErrorText(e, t("materials.uploadError")));
    } finally {
      setUploadingFile(false);
      queryClient.invalidateQueries({ queryKey: invalidateKey });
    }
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
    } catch (e) {
      setError(await storageErrorText(e, t("materials.downloadError")));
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
    savePending: saveMutation.isPending,
    addFiles,
    handleDeleteAttachment,
    handleDownload,
    removePendingFile,
    clearSchedule,
    handleSave: () => {
      setError(null);
      saveMutation.mutate();
    },
  };
}

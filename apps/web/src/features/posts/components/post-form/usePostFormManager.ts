import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postService } from "../../services/postService";
import { draftService } from "../../services/draftService";
import { usePostDraftAutosave } from "../../hooks/usePostDraftAutosave";
import { ALLOWED_MIME_TYPES } from "./constants";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../../utils/date";
import type { PostFormManager, PostFormProps } from "./types";
import type { PostAttachmentDto } from "../../models/PostAttachmentDto";

export function usePostFormManager({
  subjectId,
  post,
  onDone,
  invalidateKey,
}: Pick<PostFormProps, "subjectId" | "post" | "onDone" | "invalidateKey">): PostFormManager {
  const { t } = useTranslation("subjects");
  const queryClient = useQueryClient();
  const isEdit = post != null;

  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? false);
  const [showSchedule, setShowSchedule] = useState(Boolean(post?.publishAt || post?.expiresAt));
  const [scheduleCleared, setScheduleCleared] = useState(false);
  const [publishAt, setPublishAtState] = useState(isoToLocalDatetimeInput(post?.publishAt));
  const [expiresAt, setExpiresAtState] = useState(isoToLocalDatetimeInput(post?.expiresAt));
  const [notifyOnPublish,    setNotifyOnPublish]    = useState(post?.notifyOnPublish    ?? false);
  const [publishToAllGroups, setPublishToAllGroups] = useState(post?.publishToAllGroups ?? false);
  const [attachments, setAttachments] = useState<PostAttachmentDto[]>(post?.attachments ?? []);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  usePostDraftAutosave({
    subjectId,
    entityId:  post?.id ?? null,
    title,
    content,
    enabled:   true,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error("Naslov je obavezan");
      if (!content.trim() || content === "{}") throw new Error("Sadržaj je obavezan");
      if (publishAt && expiresAt && new Date(expiresAt) <= new Date(publishAt)) {
        throw new Error("Datum isteka mora biti posle datuma objave");
      }

      const scheduleFields = scheduleCleared ? {
        publishAt:          null,
        expiresAt:          null,
        notifyOnPublish:    false,
        publishToAllGroups: false,
      } : showSchedule ? {
        publishAt:          localDatetimeToIso(publishAt),
        expiresAt:          localDatetimeToIso(expiresAt),
        notifyOnPublish,
        publishToAllGroups,
      } : {};

      if (isEdit) {
        await postService.update(post.id, { title, content, isPublished, ...scheduleFields });
        draftService.delete("post", post.id).catch(() => undefined);
        return;
      }

      const createRes = await postService.create(subjectId, { title, content, isPublished, ...scheduleFields });
      const newPostId = createRes.data.id;
      for (const file of pendingFiles) {
        await postService.uploadAttachment(newPostId, file);
      }
      draftService.delete("post", null).catch(() => undefined);
    },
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
      setError(t("posts.allowedFormats"));
      return;
    }

    if (isEdit) {
      setUploadingFile(true);
      setError(null);
      try {
        const uploadRes = await postService.uploadAttachment(post.id, file);
        setAttachments((prev) => [...prev, uploadRes.data]);
        queryClient.invalidateQueries({ queryKey: invalidateKey });
      } catch {
        setError(t("posts.uploadError"));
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
      await postService.deleteAttachment(post.id, attachmentId);
      setAttachments((prev) => prev.filter((item) => item.id !== attachmentId));
    } catch {
      setError(t("posts.deleteFileError"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownload = async (attachmentId: number) => {
    try {
      const urlRes = await postService.getDownloadUrl(attachmentId);
      if (urlRes.data?.url) window.open(urlRes.data.url, "_blank", "noopener");
    } catch {
      setError(t("posts.downloadError"));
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
    setPublishToAllGroups(false);
    setScheduleCleared(true);
    setShowSchedule(false);
  };

  return {
    isEdit,
    title,
    setTitle,
    content,
    setContent,
    isPublished,
    setIsPublished,
    showSchedule,
    setShowSchedule,
    publishAt,
    setPublishAt,
    expiresAt,
    setExpiresAt,
    notifyOnPublish,
    setNotifyOnPublish,
    publishToAllGroups,
    setPublishToAllGroups,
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

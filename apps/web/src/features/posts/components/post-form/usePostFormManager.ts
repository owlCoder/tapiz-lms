import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postService } from "@stative/sdk/posts";
import { draftService } from "@stative/sdk/posts";
import { usePostDraftAutosave } from "../../hooks/usePostDraftAutosave";
import { useStorageErrorText } from "../../../../shared/hooks/useStorageErrorText";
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
  const storageErrorText = useStorageErrorText();
  const isEdit = post != null;

  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? false);
  // Edit mode defaults to showing the panel when the post already has scheduling
  // fields set, so an assistant editing a scheduled post doesn't lose that context.
  const [showSchedule, setShowSchedule] = useState(
    isEdit ? Boolean(post?.publishAt || post?.expiresAt) : false,
  );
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
  const [hasPoll, setHasPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [pollClosesAt, setPollClosesAt] = useState("");

  usePostDraftAutosave({
    subjectId,
    entityId:  post?.id ?? null,
    title,
    content,
    enabled:   true,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error(t("posts.titleRequired"));
      if (!content.trim() || content === "{}") throw new Error(t("posts.contentRequired"));
      if (publishAt && expiresAt && new Date(expiresAt) <= new Date(publishAt)) {
        throw new Error(t("posts.expiresAfterPublish"));
      }

      const trimmedPollOptions = hasPoll ? pollOptions.map((o) => o.trim()).filter(Boolean) : [];
      if (hasPoll && trimmedPollOptions.length < 2) {
        throw new Error(t("posts.poll.needTwoOptions"));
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

      const createRes = await postService.create(subjectId, {
        title, content, isPublished, ...scheduleFields,
        ...(trimmedPollOptions.length >= 2 ? {
          pollOptions: trimmedPollOptions.map((label) => ({ label })),
          pollClosesAt: localDatetimeToIso(pollClosesAt),
        } : {}),
      });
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
    onError: async (e: Error) => setError(await storageErrorText(e, e.message)),
  });

  const handleFilesSelected = async (files: FileList) => {
    const file = files[0];
    if (!file) return;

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
      } catch (e) {
        setError(await storageErrorText(e, t("posts.uploadError")));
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
    } catch (e) {
      setError(await storageErrorText(e, t("posts.downloadError")));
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
  };

  const toggleSchedule = () => setShowSchedule((prev) => !prev);

  const togglePoll = () => setHasPoll((prev) => !prev);

  const setPollOption = (index: number, value: string) => {
    setPollOptions((prev) => prev.map((option, i) => (i === index ? value : option)));
  };

  const addPollOption = () => setPollOptions((prev) => [...prev, ""]);

  const removePollOption = (index: number) => {
    setPollOptions((prev) => prev.filter((_, i) => i !== index));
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
    savePending: saveMutation.isPending,
    handleFilesSelected,
    handleDeleteAttachment,
    handleDownload,
    removePendingFile,
    clearSchedule,
    toggleSchedule,
    handleSave: () => {
      setError(null);
      saveMutation.mutate();
    },
    hasPoll,
    togglePoll,
    pollOptions,
    setPollOption,
    addPollOption,
    removePollOption,
    pollClosesAt,
    setPollClosesAt,
  };
}

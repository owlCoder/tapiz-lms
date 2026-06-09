import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { postService } from "@tapizlabs/sdk/resources/posts/postService";
import { ALLOWED_MIME_TYPES } from "../post-form/constants";
import type { PostAttachmentDto } from "../../models/PostAttachmentDto";
import type { PostEditorModalManager, PostEditorModalProps } from "./types";

export function usePostEditorModalManager({
  subjectId,
  post,
  onClose,
}: Pick<PostEditorModalProps, "subjectId" | "post" | "onClose">): PostEditorModalManager {
  const { t } = useTranslation("subjects");
  const queryClient = useQueryClient();
  const isEdit = post != null;

  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? false);
  const [attachments, setAttachments] = useState<PostAttachmentDto[]>(post?.attachments ?? []);
  const [deletingId, setDeletingId] = useState<number | null>(null);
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
        return;
      }

      const createRes = await postService.create(subjectId, { title, content, isPublished });
      const newPostId = createRes.data.id;
      for (const file of pendingFiles) {
        await postService.uploadAttachment(newPostId, file);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.postsBySubject(subjectId) });
      if (isEdit) queryClient.invalidateQueries({ queryKey: qk.post(post.id) });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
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
        queryClient.invalidateQueries({ queryKey: qk.post(post.id) });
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
      queryClient.invalidateQueries({ queryKey: qk.post(post.id) });
    } catch {
      setError(t("posts.deleteFileError"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownload = async (attachmentId: number) => {
    try {
      const downloadRes = await postService.getDownloadUrl(attachmentId);
      if (downloadRes.data?.url) window.open(downloadRes.data.url, "_blank", "noopener");
    } catch {
      setError(t("posts.downloadError"));
    }
  };

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  return {
    isEdit,
    title,
    content,
    isPublished,
    attachments,
    pendingFiles,
    uploadingFile,
    deletingId,
    error,
    fileInputRef,
    savePending: saveMutation.isPending,
    setTitle,
    setContent,
    setIsPublished,
    setError,
    handleFileSelect,
    handleDeleteAttachment,
    handleDownload,
    removePendingFile,
    openFilePicker: () => fileInputRef.current?.click(),
    handleSave: () => {
      setError(null);
      saveMutation.mutate();
    },
  };
}


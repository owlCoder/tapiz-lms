import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { NewsPost, NewsPostType } from "../models";
import { newsService } from "@tapizlabs/sdk/resources/news/newsService";
import {
  compressImageToDataUrl,
  hydrateEditorMarkdown,
  prepareEditorMarkdown,
  renderMarkdownToHtml,
  toAdminNewsErrorMessage,
} from "../utils";
import { matchesQuery } from "../../../utils/search";

interface UseAdminNewsManagerParams {
  t: (key: string) => string;
  showToast: (message: string, success: boolean) => void;
}

export function useAdminNewsManager({ t, showToast }: UseAdminNewsManagerParams) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [contentMarkdown, setContentMarkdown] = useState("");
  const [type, setType] = useState<NewsPostType>("news");
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageDataById, setImageDataById] = useState<Record<string, string>>({});
  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const typeOptions: Array<{ value: NewsPostType; label: string }> = useMemo(
    () => [
      { value: "maintenance", label: t("news.types.maintenance") },
      { value: "news", label: t("news.types.news") },
      { value: "info", label: t("news.types.info") },
    ],
    [t]
  );

  const contentForSubmit = useMemo(
    () => hydrateEditorMarkdown(contentMarkdown, imageDataById),
    [contentMarkdown, imageDataById]
  );
  const previewHtml = useMemo(() => renderMarkdownToHtml(contentForSubmit), [contentForSubmit]);

  const {
    data: posts = [],
    isLoading: loading,
    refetch: refetchPosts,
  } = useQuery<NewsPost[]>({
    queryKey: ["admin", "news-posts"],
    queryFn: async () => {
      try {
        return await newsService.listAll();
      } catch (error) {
        showToast(toAdminNewsErrorMessage(error) ?? t("news.toastLoadError"), false);
        throw error;
      }
    },
  });

  const filteredPosts = useMemo(() => {
    const value = query.trim();
    if (!value) return posts;
    return posts.filter((post) =>
      matchesQuery(value, post.title, post.summary, post.contentMarkdown, t(`news.types.${post.type}`))
    );
  }, [posts, query, t]);

  const resetForm = () => {
    setTitle("");
    setSummary("");
    setContentMarkdown("");
    setImageDataById({});
    setType("news");
    setEditingId(null);
    setFormError(null);
  };

  const openCreate = () => {
    resetForm();
    setShowComposer(true);
  };

  const openEdit = (post: NewsPost) => {
    const prepared = prepareEditorMarkdown(post.contentMarkdown);
    setEditingId(post.id);
    setTitle(post.title);
    setSummary(post.summary);
    setType(post.type);
    setContentMarkdown(prepared.contentMarkdown);
    setImageDataById(prepared.imageDataById);
    setFormError(null);
    setShowComposer(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeComposer = () => {
    resetForm();
    setShowComposer(false);
  };

  const submitPost = async () => {
    if (!title.trim() || !summary.trim() || !contentMarkdown.trim()) {
      setFormError(t("news.requiredError"));
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        summary: summary.trim(),
        contentMarkdown: contentForSubmit.trim(),
        type,
      };

      if (editingId) {
        await newsService.update(editingId, payload);
        showToast(t("news.toastUpdated"), true);
      } else {
        await newsService.create({ ...payload, published: false });
        showToast(t("news.toastCreated"), true);
      }

      closeComposer();
      await refetchPosts();
    } catch (error) {
      const fallback = editingId ? t("news.toastUpdateError") : t("news.toastCreateError");
      showToast(toAdminNewsErrorMessage(error) ?? fallback, false);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (id: number, next: boolean) => {
    try {
      await newsService.setPublished(id, next);
      showToast(next ? t("news.toastPublished") : t("news.toastUnpublished"), true);
      await refetchPosts();
    } catch (error) {
      showToast(toAdminNewsErrorMessage(error) ?? t("news.toastPublishError"), false);
    }
  };

  const removePost = async (id: number) => {
    try {
      await newsService.remove(id);
      showToast(t("news.toastDeleted"), true);
      if (editingId === id) closeComposer();
      await refetchPosts();
    } catch (error) {
      showToast(toAdminNewsErrorMessage(error) ?? t("news.toastDeleteError"), false);
    }
  };

  const onAddImage = async (file: File) => {
    setImageBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const imageId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const safeName = file.name.replace(/\.[^.]+$/, "").replace(/\s+/g, "-").toLowerCase() || "image";
      setImageDataById((prev) => ({ ...prev, [imageId]: dataUrl }));
      setContentMarkdown((prev) => `${prev}${prev ? "\n\n" : ""}![${safeName}](image://${imageId})`);
    } finally {
      setImageBusy(false);
    }
  };

  return {
    title,
    setTitle,
    summary,
    setSummary,
    contentMarkdown,
    setContentMarkdown,
    type,
    setType,
    saving,
    imageBusy,
    showComposer,
    editingId,
    formError,
    query,
    setQuery,
    typeOptions,
    previewHtml,
    posts,
    filteredPosts,
    loading,
    openCreate,
    openEdit,
    closeComposer,
    submitPost,
    togglePublish,
    removePost,
    onAddImage,
  };
}

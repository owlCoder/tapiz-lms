import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { postService } from "@tapizlabs/sdk/posts";
import { ActionMenu, Button, Check, ConfirmDialog, Ellipsis, FormError, Input, Plus, Select, Trash, X } from "@tapizlabs/ui";
import type { PostTemplateDto } from "../../models/PostTemplateDto";

interface PostTemplateSectionProps {
  subjectId: number;
  /** Current form values, used when saving the form as a new template. */
  title: string;
  content: string;
  /** Applies a chosen template's values back into the form. */
  onApply: (template: PostTemplateDto) => void;
}

const TEMPLATES_KEY = ["posts", "templates"] as const;

/**
 * Reusable post skeletons. Deliberately separate from the draft autosave: a draft is the
 * in-progress edit of one specific post, a template is a named starting point reused across
 * many posts.
 */
export function PostTemplateSection({ subjectId, title, content, onApply }: PostTemplateSectionProps) {
  const { t } = useTranslation("subjects");
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState("");
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PostTemplateDto | null>(null);

  const { data: templates = [] } = useQuery({
    queryKey: TEMPLATES_KEY,
    queryFn: () => postService.listTemplates().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: () => postService.createTemplate({ name: name.trim(), title, content, subjectId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
      setSaving(false);
      setName("");
      setError(null);
    },
    onError: () => setError(t("posts.templates.saveError")),
  });

  const deleteMutation = useMutation({
    mutationFn: (templateId: number) => postService.deleteTemplate(templateId),
    onSuccess: (_result, templateId) => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
      if (selectedId === String(templateId)) setSelectedId("");
      setDeleteTarget(null);
    },
    onError: () => {
      setError(t("posts.templates.deleteError"));
      setDeleteTarget(null);
    },
  });

  const selected = templates.find((tpl) => String(tpl.id) === selectedId) ?? null;
  // A template with neither a title nor body would apply as a no-op.
  const canSave = Boolean(name.trim()) && Boolean(content.trim());

  const menu = [
    { key: "save", label: t("posts.templates.saveCurrentBtn"), icon: <Plus size={14} />, disabled: !content.trim(), onSelect: () => setSaving(true) },
    ...(selected ? [{ key: "delete", label: t("posts.templates.deleteBtn"), icon: <Trash size={14} />, danger: true, onSelect: () => setDeleteTarget(selected) }] : []),
  ];

  return (
    <div className="flex flex-col gap-2">
      {saving ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-48 flex-1">
            <Input autoFocus placeholder={t("posts.templates.namePlaceholder")} aria-label={t("posts.templates.namePlaceholder")} value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <Button type="button" variant="secondary" size="sm" icon={<X size={14} />} onClick={() => { setSaving(false); setName(""); setError(null); }}>
            {t("posts.cancel")}
          </Button>
          <Button type="button" variant="inverse" size="sm" disabled={!canSave} loading={createMutation.isPending} icon={<Check size={14} />} onClick={() => createMutation.mutate()}>
            {t("posts.templates.confirmSaveBtn")}
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Select
              value={selectedId}
              disabled={templates.length === 0}
              onChange={(event) => {
                setSelectedId(event.target.value);
                const template = templates.find((item) => String(item.id) === event.target.value);
                if (template) onApply(template);
              }}
              aria-label={t("posts.templates.pickLabel")}
            >
              <option value="">{templates.length === 0 ? t("posts.templates.none") : t("posts.templates.pickPlaceholder")}</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>{template.name}</option>
              ))}
            </Select>
          </div>
          <ActionMenu label={t("posts.templates.heading")} icon={<Ellipsis size={16} />} buttonIconOnly items={menu} />
        </div>
      )}

      {error && <FormError message={error} />}

      {deleteTarget && (
        <ConfirmDialog
          title={t("posts.templates.deleteConfirmTitle")}
          description={t("posts.templates.deleteConfirmDescription", { name: deleteTarget.name })}
          confirmLabel={t("posts.templates.deleteBtn")}
          danger
          icon={<Trash size={16} />}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

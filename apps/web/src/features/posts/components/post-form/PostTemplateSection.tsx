import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { postService } from "@tapizlabs/sdk/posts";
import { Button, ConfirmDialog, FormError, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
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

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Icon.FileText size={14} className="text-primary-300" />
        <span className="text-sm font-semibold text-txt-2">{t("posts.templates.heading")}</span>
      </div>

      {templates.length === 0 ? (
        <p className="text-xs text-txt-3">{t("posts.templates.empty")}</p>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <Select
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
              aria-label={t("posts.templates.pickLabel")}
            >
              <option value="">{t("posts.templates.pickPlaceholder")}</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
              ))}
            </Select>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={!selected}
            icon={<Icon.Check size={14} />}
            onClick={() => selected && onApply(selected)}
          >
            {t("posts.templates.applyBtn")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!selected}
            icon={<Icon.Trash size={14} />}
            onClick={() => selected && setDeleteTarget(selected)}
          >
            {t("posts.templates.deleteBtn")}
          </Button>
        </div>
      )}

      {saving ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <input
              autoFocus
              className="input-field"
              placeholder={t("posts.templates.namePlaceholder")}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            disabled={!canSave}
            loading={createMutation.isPending}
            icon={<Icon.Check size={14} />}
            onClick={() => createMutation.mutate()}
          >
            {t("posts.templates.confirmSaveBtn")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon.X size={14} />}
            onClick={() => { setSaving(false); setName(""); setError(null); }}
          >
            {t("posts.cancel")}
          </Button>
        </div>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          disabled={!content.trim()}
          icon={<Icon.Plus size={14} />}
          onClick={() => setSaving(true)}
        >
          {t("posts.templates.saveCurrentBtn")}
        </Button>
      )}

      {!content.trim() && !saving && (
        <p className="text-2xs text-txt-3">{t("posts.templates.needContentHint")}</p>
      )}

      {error && <FormError message={error} />}

      {deleteTarget && (
        <ConfirmDialog
          title={t("posts.templates.deleteConfirmTitle")}
          description={t("posts.templates.deleteConfirmDescription", { name: deleteTarget.name })}
          confirmLabel={t("posts.templates.deleteBtn")}
          danger
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

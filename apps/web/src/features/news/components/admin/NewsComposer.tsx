import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";
import type { NewsPostType } from "../../models/NewsPost";

interface NewsComposerProps {
  editingId: number | null;
  title: string;
  summary: string;
  contentMarkdown: string;
  type: NewsPostType;
  typeOptions: Array<{ value: NewsPostType; label: string }>;
  formError: string | null;
  imageBusy: boolean;
  previewHtml: string;
  saving: boolean;
  onTitleChange: (value: string) => void;
  onSummaryChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onTypeChange: (value: NewsPostType) => void;
  onAddImage: (file: File) => void;
  onCancel: () => void;
  onSubmit: () => void;
  t: (key: string) => string;
}

export function NewsComposer({
  editingId,
  title,
  summary,
  contentMarkdown,
  type,
  typeOptions,
  formError,
  imageBusy,
  previewHtml,
  saving,
  onTitleChange,
  onSummaryChange,
  onContentChange,
  onTypeChange,
  onAddImage,
  onCancel,
  onSubmit,
  t,
}: NewsComposerProps) {
  return (
    <div className="border border-border bg-ink-200 p-4 mb-5 space-y-3 animate-fade-in-up">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-txt-1">
        <Icon.Edit size={14} />
        {editingId ? t("news.editPost") : t("news.newPost")}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input className="input-field" placeholder={t("news.titlePlaceholder")} value={title} onChange={(e) => onTitleChange(e.target.value)} />
        <select className="input-field" value={type} onChange={(e) => onTypeChange(e.target.value as NewsPostType)}>
          {typeOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <input className="input-field" placeholder={t("news.summaryPlaceholder")} value={summary} onChange={(e) => onSummaryChange(e.target.value)} />
      <textarea
        className="input-field min-h-48 news-markdown-input"
        placeholder={t("news.contentPlaceholder")}
        value={contentMarkdown}
        onChange={(e) => onContentChange(e.target.value)}
      />
      {formError && <div className="border border-warn/40 bg-warn/10 px-3 py-2 text-xs text-warn">{formError}</div>}
      <div className="flex flex-wrap items-center gap-2">
        <label className={`btn-secondary inline-flex items-center gap-2 px-3 py-1.5 text-sm ${imageBusy ? "opacity-70 pointer-events-none" : "cursor-pointer"}`}>
          <Icon.Image size={14} />
          <span>{imageBusy ? t("news.compressing") : t("news.addImage")}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onAddImage(f);
              e.currentTarget.value = "";
            }}
          />
        </label>
      </div>
      <div className="news-markdown-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
      <div className="flex gap-2 justify-end mt-3">
        <Button variant="secondary" size="xs" icon={<Icon.X size={12} />} onClick={onCancel}>
          {t("news.cancel")}
        </Button>
        <Button variant="primary" size="xs" icon={<Icon.Check size={12} />} onClick={onSubmit} disabled={saving}>
          {saving ? t("news.saving") : editingId ? t("news.updatePost") : t("news.create")}
        </Button>
      </div>
    </div>
  );
}

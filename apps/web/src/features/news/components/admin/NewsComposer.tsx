import * as Icon from "@tapizlabs/ui";
import { Select } from "@tapizlabs/ui";
import type { NewsPostType } from "../../models";

interface NewsComposerProps {
  title: string;
  summary: string;
  contentMarkdown: string;
  type: NewsPostType;
  typeOptions: Array<{ value: NewsPostType; label: string }>;
  formError: string | null;
  imageBusy: boolean;
  previewHtml: string;
  onTitleChange: (value: string) => void;
  onSummaryChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onTypeChange: (value: NewsPostType) => void;
  onAddImage: (file: File) => void;
  t: (key: string) => string;
}

export function NewsComposer({
  title,
  summary,
  contentMarkdown,
  type,
  typeOptions,
  formError,
  imageBusy,
  previewHtml,
  onTitleChange,
  onSummaryChange,
  onContentChange,
  onTypeChange,
  onAddImage,
  t,
}: NewsComposerProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input className="input-field" placeholder={t("news.titlePlaceholder")} value={title} onChange={(e) => onTitleChange(e.target.value)} />
        <Select className="input-field" value={type} onChange={(e) => onTypeChange(e.target.value as NewsPostType)}>
          {typeOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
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
    </div>
  );
}


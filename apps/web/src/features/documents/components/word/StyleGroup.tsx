import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";

const STYLES = [
  { level: 0, key: "editor.bodyText", sample: "text-sm" },
  { level: 1, key: "editor.heading1", sample: "text-lg font-bold" },
  { level: 2, key: "editor.heading2", sample: "text-base font-bold" },
  { level: 3, key: "editor.heading3", sample: "text-sm font-bold" },
] as const;

/** The paragraph styles as tiles that show how each one looks. */
export function StyleGroup({ editor }: { editor: Editor }) {
  const { t } = useTranslation("documents");
  const quote = editor.isActive("blockquote");
  const current = [1, 2, 3].find((level) => editor.isActive("heading", { level })) ?? 0;
  const tile = (active: boolean) => `flex h-14 w-18 shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border ${
    active ? "border-(--tapiz-accent) bg-(--tapiz-accent-soft)" : "border-(--tapiz-card-border) hover:bg-(--tapiz-hover)"
  }`;

  return (
    <RibbonGroup label={t("word.group.styles")}>
      {STYLES.map(({ level, key, sample }) => (
        <button
          key={level}
          type="button"
          aria-pressed={!quote && current === level}
          className={tile(!quote && current === level)}
          onClick={() => {
            if (level === 0) editor.chain().focus().setParagraph().run();
            else editor.chain().focus().setHeading({ level }).run();
          }}
        >
          <span className={`leading-6 text-txt-1 ${sample}`} aria-hidden="true">AaBb</span>
          <span className="max-w-full truncate px-1 text-3xs text-txt-3">{t(key)}</span>
        </button>
      ))}
      <button type="button" aria-pressed={quote} className={tile(quote)} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
        <span className="text-sm leading-6 text-txt-2 italic" aria-hidden="true">“AaBb”</span>
        <span className="text-3xs text-txt-3">{t("editor.blockquote")}</span>
      </button>
    </RibbonGroup>
  );
}

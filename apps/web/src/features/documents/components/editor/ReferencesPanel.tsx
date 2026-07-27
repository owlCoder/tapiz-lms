import { useEffect, useReducer } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";

interface HeadingEntry {
  pos: number;
  level: number;
  text: string;
}

function collectHeadings(editor: Editor): HeadingEntry[] {
  const entries: HeadingEntry[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "heading" && (node.attrs.level === 1 || node.attrs.level === 2 || node.attrs.level === 3)) {
      entries.push({ pos, level: node.attrs.level as number, text: node.textContent });
    }
  });
  return entries;
}

interface Props {
  editor: Editor | null;
}

/** Table of contents built from heading nodes; clicking scrolls to that heading. */
export function ReferencesPanel({ editor }: Props) {
  const { t } = useTranslation("documents");
  const [, force] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (!editor) return;
    editor.on("transaction", force);
    return () => { editor.off("transaction", force); };
  }, [editor]);

  if (!editor) return null;

  const headings = collectHeadings(editor);

  /*
   * Outer chrome (height, border, background, scrolling) belongs to the ribbon wrapper in
   * `DocumentEditor`, so this tab is exactly as tall as every other one.
   *
   * The entries are laid out in columns rather than one long list: the ribbon is a wide, short strip,
   * so a vertical list would show two headings and hide the rest behind a scroll.
   */
  return (
    <>
      <div className="mb-1.5 flex items-baseline gap-2">
        <span className="text-2xs font-semibold uppercase tracking-[0.08em] text-txt-4">
          {t("references.toc")}
        </span>
        {headings.length > 0 ? (
          <span className="text-2xs text-txt-4">
            {t("references.headingCount", { count: headings.length })}
          </span>
        ) : null}
      </div>
      {headings.length === 0 ? (
        <p className="text-xs text-txt-4">{t("references.empty")}</p>
      ) : (
        <ul className="flex flex-col flex-wrap gap-x-6 gap-y-0.5" style={{ maxHeight: "3.75rem" }}>
          {headings.map((h) => (
            <li key={h.pos} className="min-w-0 max-w-64">
              <button
                type="button"
                title={t("references.goTo")}
                onClick={() =>
                  editor.chain().focus().setTextSelection(h.pos).scrollIntoView().run()
                }
                className={`block w-full truncate rounded-sm py-0.5 pr-2 text-left text-xs transition-colors hover:text-primary-300 ${
                  h.level === 1
                    ? "pl-0 font-semibold text-txt-1"
                    : h.level === 2
                      ? "pl-3 text-txt-2"
                      : "pl-6 text-txt-3"
                }`}
              >
                {h.text || t("references.untitled")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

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

  return (
    <div className="flex max-h-50 flex-col gap-0 overflow-y-auto border-b border-border bg-ink-200 px-4 py-3">
      <div className="mb-2 text-[11px] font-medium text-txt-4">
        {t("references.toc")}
      </div>
      {headings.length === 0 ? (
        <p className="text-xs text-txt-4">{t("references.empty")}</p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {headings.map((h) => (
            <li key={h.pos}>
              <button
                type="button"
                title={t("references.goTo")}
                onClick={() =>
                  editor.chain().focus().setTextSelection(h.pos).scrollIntoView().run()
                }
                className={`w-full rounded-sm py-0.5 pr-2 text-left text-xs transition-colors hover:opacity-80 ${
                  h.level === 1
                    ? "pl-2 font-semibold text-txt-1"
                    : h.level === 2
                      ? "pl-6 text-txt-2"
                      : "pl-10 text-txt-3"
                }`}
              >
                {h.text || "—"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

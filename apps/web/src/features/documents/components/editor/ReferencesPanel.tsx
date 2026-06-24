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
    <div
      className="flex flex-col gap-0 overflow-y-auto px-4 py-3"
      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-200)", maxHeight: 200 }}
    >
      <div className="mb-2 text-[10px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-txt-4)" }}>
        {t("references.toc")}
      </div>
      {headings.length === 0 ? (
        <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>{t("references.empty")}</p>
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
                className="w-full rounded-sm px-2 py-0.5 text-left text-xs transition-colors hover:opacity-80"
                style={{
                  paddingLeft: h.level === 1 ? "0.5rem" : h.level === 2 ? "1.5rem" : "2.5rem",
                  color: h.level === 1 ? "var(--color-txt-1)" : h.level === 2 ? "var(--color-txt-2)" : "var(--color-txt-3)",
                  fontWeight: h.level === 1 ? 600 : 400,
                  background: "transparent",
                }}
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

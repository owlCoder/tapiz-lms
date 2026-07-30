import { useEffect, useReducer } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { RibbonGroup, RibbonSeparator } from "./ribbonPrimitives";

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
    <>
      <RibbonGroup label={t("references.toc")}>
        <div className="flex h-full items-center gap-3">
          <div className="grid size-14 shrink-0 place-items-center rounded-xl border border-primary-300/18 bg-primary-300/8 text-primary-300">
            <Icon.FileText size={24} />
          </div>
          <div className="min-w-28">
            <div className="text-lg font-semibold tabular-nums text-txt-1">{headings.length}</div>
            <div className="text-2xs leading-4 text-txt-4">
              {t("references.headingCount", { count: headings.length })}
            </div>
          </div>
        </div>
      </RibbonGroup>
      <RibbonSeparator />
      <RibbonGroup label={t("references.structure")}>
        {headings.length === 0 ? (
          <div className="flex h-full min-w-72 items-center rounded-xl border border-dashed border-border/70 bg-ink-300/35 px-4 text-xs text-txt-4">
            {t("references.empty")}
          </div>
        ) : (
          <ul className="flex h-full items-center gap-2">
            {headings.map((h) => (
              <li key={h.pos} className="min-w-0">
                <button
                  type="button"
                  title={t("references.goTo")}
                  onClick={() =>
                    editor.chain().focus().setTextSelection(h.pos).scrollIntoView().run()
                  }
                  className="group flex h-14 w-44 items-center gap-2 rounded-xl border border-border/50 bg-ink-300/55 px-3 text-left transition-colors hover:border-primary-300/25 hover:bg-ink-400"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink-100/60 text-3xs font-bold text-primary-300">
                    H{h.level}
                  </span>
                  <span className="min-w-0">
                    <span className={`block truncate text-xs ${h.level === 1 ? "font-semibold text-txt-1" : "text-txt-2"}`}>
                      {h.text || t("references.untitled")}
                    </span>
                    <span className="mt-0.5 block text-3xs text-txt-4 group-hover:text-primary-300">
                      {t("references.goTo")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </RibbonGroup>
    </>
  );
}

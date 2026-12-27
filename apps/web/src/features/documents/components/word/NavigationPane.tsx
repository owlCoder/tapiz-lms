import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";

/** The headings of the document down the left side; clicking one jumps to it. */
export function NavigationPane({ editor }: { editor: Editor }) {
  const { t } = useTranslation("documents");
  const headings: { pos: number; level: number; text: string }[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "heading" && (node.attrs.level as number) <= 3) {
      headings.push({ pos, level: node.attrs.level as number, text: node.textContent });
    }
  });
  // The heading the cursor is under.
  const current = [...headings].reverse().find((heading) => heading.pos <= editor.state.selection.from);

  return (
    <aside className="hidden w-56 shrink-0 flex-col overflow-y-auto border-r border-(--tapiz-card-border) bg-(--tapiz-bg-surface) p-2 xl:flex">
      <h3 className="px-2 py-1.5 text-xs font-semibold text-txt-3">{t("word.navigation")}</h3>
      {headings.length === 0 ? (
        <p className="px-2 text-xs text-txt-4">{t("references.empty")}</p>
      ) : (
        <ul className="space-y-0.5">
          {headings.map((heading) => (
            <li key={heading.pos}>
              <button
                type="button"
                title={t("references.goTo")}
                aria-current={heading === current ? "location" : undefined}
                onClick={() => editor.chain().focus().setTextSelection(heading.pos).scrollIntoView().run()}
                className={`block w-full cursor-pointer truncate rounded-md border-l-2 py-1 pr-2 text-left text-xs ${
                  heading === current ? "border-(--tapiz-accent) bg-(--tapiz-accent-soft)" : "border-transparent hover:bg-(--tapiz-hover)"
                } ${heading.level === 1 ? "pl-2 font-semibold text-txt-1" : heading.level === 2 ? "pl-4 text-txt-2" : "pl-6 text-txt-3"}`}
              >
                {heading.text || t("references.untitled")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

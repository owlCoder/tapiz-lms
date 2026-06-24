import { useEffect, useReducer } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { RibbonGroup, Row } from "./ribbonPrimitives";

interface Props {
  editor: Editor | null;
}

function countParagraphs(editor: Editor): number {
  let count = 0;
  editor.state.doc.descendants((node) => {
    if (node.type.name === "paragraph" && node.textContent.trim().length > 0) count++;
  });
  return count;
}

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-center gap-0.5 px-3">
      <span className="text-base font-semibold tabular-nums" style={{ color: "var(--color-txt-1)" }}>
        {value.toLocaleString()}
      </span>
      <span className="text-[10px] font-medium uppercase tracking-[0.06em]" style={{ color: "var(--color-txt-4)" }}>
        {label}
      </span>
    </div>
  );
}

/** Live word/character/paragraph count for the Review tab. */
export function ReviewPanel({ editor }: Props) {
  const { t } = useTranslation("documents");
  const [, force] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (!editor) return;
    editor.on("transaction", force);
    return () => { editor.off("transaction", force); };
  }, [editor]);

  if (!editor) return null;

  const words      = editor.storage.characterCount.words() as number;
  const characters = editor.storage.characterCount.characters() as number;
  const paragraphs = countParagraphs(editor);

  return (
    <div
      className="flex items-stretch gap-0 overflow-x-auto px-1 py-1"
      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}
    >
      <RibbonGroup label={t("review.title")}>
        <Row>
          <StatCell label={t("review.words")}      value={words} />
          <span className="h-8 w-px self-center" style={{ background: "var(--color-border)" }} />
          <StatCell label={t("review.characters")} value={characters} />
          <span className="h-8 w-px self-center" style={{ background: "var(--color-border)" }} />
          <StatCell label={t("review.paragraphs")} value={paragraphs} />
        </Row>
      </RibbonGroup>
    </div>
  );
}

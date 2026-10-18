import { useEffect, useReducer } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { RibbonGroup, RibbonSeparator, Row } from "./ribbonPrimitives";

/** Average silent reading speed for prose, used for the estimate only. */
const WORDS_PER_MINUTE = 200;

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

/*
 * Sentence count by terminator run, so "Zar ne?!" counts once rather than twice. Headings are
 * skipped: they rarely end in punctuation and would otherwise never be counted at all, which reads
 * as the number being wrong.
 */
function countSentences(editor: Editor): number {
  let count = 0;
  editor.state.doc.descendants((node) => {
    if (!node.isTextblock || node.type.name === "heading") return;
    const text = node.textContent.trim();
    if (!text) return;
    const terminated = text.match(/[.!?…]+(\s|$)/g)?.length ?? 0;
    // A trailing fragment with no terminator is still a sentence in progress.
    count += terminated > 0 ? terminated : 1;
  });
  return count;
}

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-18 flex-col items-center gap-0.5 rounded-xl border border-border/45 bg-ink-300/55 px-3 py-2">
      <span className="text-base font-semibold tabular-nums text-txt-1">
        {value.toLocaleString()}
      </span>
      <span className="text-2xs font-medium text-txt-4">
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

  const sentences = countSentences(editor);
  const readingMinutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));

  /* Outer chrome (height, border, background, scrolling) belongs to the ribbon wrapper in
     `DocumentEditor`, so every tab is exactly the same height. Panels only lay out their groups. */
  return (
    <>
      <RibbonGroup label={t("review.title")}>
        <Row>
          <StatCell label={t("review.words")}      value={words} />
          <span className="h-8 w-px self-center bg-border" />
          <StatCell label={t("review.characters")} value={characters} />
          <span className="h-8 w-px self-center bg-border" />
          <StatCell label={t("review.paragraphs")} value={paragraphs} />
          <span className="h-8 w-px self-center bg-border" />
          <StatCell label={t("review.sentences")}  value={sentences} />
        </Row>
      </RibbonGroup>
      <RibbonSeparator />
      <RibbonGroup label={t("review.readingTitle")}>
        <Row>
          <div className="flex min-w-28 flex-col items-center gap-0.5 rounded-xl border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-4 py-2">
            <span className="text-base font-semibold tabular-nums text-txt-1">
              {t("review.readingMinutes", { count: readingMinutes })}
            </span>
            <span className="text-2xs font-medium text-txt-4">{t("review.readingTime")}</span>
          </div>
        </Row>
      </RibbonGroup>
    </>
  );
}

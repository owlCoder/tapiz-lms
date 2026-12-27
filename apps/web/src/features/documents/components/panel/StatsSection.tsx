import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";
import { documentStats } from "../../models/documentStats";

export function StatsSection({ editor }: { editor: Editor }) {
  const { t } = useTranslation("documents");
  const blocks: { heading: boolean; text: string }[] = [];
  editor.state.doc.descendants((node) => {
    if (node.isTextblock) blocks.push({ heading: node.type.name === "heading", text: node.textContent });
  });
  const stats = documentStats(blocks, editor.storage.characterCount.words() as number);
  const rows = [
    [t("review.words"), stats.words],
    [t("review.characters"), editor.storage.characterCount.characters() as number],
    [t("review.paragraphs"), stats.paragraphs],
    [t("review.sentences"), stats.sentences],
    [t("review.readingTime"), t("review.readingMinutes", { count: stats.minutes })],
  ] as const;

  return (
    <InspectorSection title={t("review.title")} collapsible defaultOpen={false}>
      <dl className="space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-txt-3">{label}</dt>
            <dd className="font-semibold tabular-nums text-txt-1">{value}</dd>
          </div>
        ))}
      </dl>
    </InspectorSection>
  );
}

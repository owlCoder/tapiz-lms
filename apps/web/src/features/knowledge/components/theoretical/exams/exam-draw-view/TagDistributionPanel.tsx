import type { QuestionTagDto } from "../../../../models/QuestionBank";

interface TagDistributionPanelProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  bankTags: QuestionTagDto[];
  tagDistribution: Record<number, string>;
  onTagDistributionChange: React.Dispatch<React.SetStateAction<Record<number, string>>>;
}

/** How many questions to draw from each tag. */
export function TagDistributionPanel({ t, bankTags, tagDistribution, onTagDistributionChange }: TagDistributionPanelProps) {
  if (bankTags.length === 0) return <p className="text-sm text-txt-3">{t("banks.tags.empty")}</p>;

  return (
    <ul className="space-y-2">
      {bankTags.map((tag) => (
        <li key={tag.id}>
          <label className="flex items-center gap-3 rounded-xl border border-border px-3 py-2">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{tag.name}</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              className="input-field w-20 text-center"
              value={tagDistribution[tag.id] ?? ""}
              onChange={(event) => onTagDistributionChange((current) => ({ ...current, [tag.id]: event.target.value }))}
              placeholder="0"
            />
          </label>
        </li>
      ))}
    </ul>
  );
}

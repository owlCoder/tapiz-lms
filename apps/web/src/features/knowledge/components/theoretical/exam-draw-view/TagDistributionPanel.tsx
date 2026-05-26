import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Refresh } from "../../../../../shared/components/icons";
import type { QuestionTagDto } from "../../../models/QuestionBank";

interface TagDistributionPanelProps {
  t: (key: string) => string;
  bankTags: QuestionTagDto[];
  loading: boolean;
  tagDistribution: Record<number, string>;
  onTagDistributionChange: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  onApply: () => void;
}

export function TagDistributionPanel({
  t,
  bankTags,
  loading,
  tagDistribution,
  onTagDistributionChange,
  onApply,
}: TagDistributionPanelProps) {
  return (
    <div className="space-y-2 border border-border-hi bg-ink-300 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-txt-3">{t("quiz.tagDistribTitle")}</p>
      {bankTags.map((tag) => (
        <div key={tag.id} className="flex items-center gap-2">
          <span className="min-w-24 text-xs font-semibold" style={{ color: tag.color }}>
            {tag.name}
          </span>
          <input
            type="number"
            min={0}
            className="w-14 border border-border-hi bg-ink-200 px-2 py-1 text-xs text-txt-1 outline-none"
            value={tagDistribution[tag.id] ?? ""}
            onChange={(event) =>
              onTagDistributionChange((currentDistribution) => ({
                ...currentDistribution,
                [tag.id]: event.target.value,
              }))
            }
            placeholder="0"
          />
        </div>
      ))}
      <Button size="xs" variant="ghost" icon={<Refresh size={11} />} onClick={onApply} disabled={loading}>
        {t("quiz.tagDistribApply")}
      </Button>
    </div>
  );
}

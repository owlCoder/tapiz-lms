import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Refresh, X } from "../../../../../shared/components/icons";
import type { QuestionTagDto } from "../../../models/QuestionBank";

interface TagDistributionPanelProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  bankTags: QuestionTagDto[];
  loading: boolean;
  tagDistribution: Record<number, string>;
  onTagDistributionChange: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  onApply: () => void;
  onReset: () => void;
}

export function TagDistributionPanel({
  t,
  bankTags,
  loading,
  tagDistribution,
  onTagDistributionChange,
  onApply,
  onReset,
}: TagDistributionPanelProps) {
  return (
    <div className="space-y-4 border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-txt-3">{t("quiz.tagDistribTitle")}</p>

      {bankTags.length === 0 ? (
        <p className="text-xs text-txt-4">{t("banks.tags.empty")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {bankTags.map((tag) => (
            <div key={tag.id} className="flex items-center justify-between gap-3 border border-border-hi bg-ink-200 px-3 py-2">
              <span className="truncate text-xs font-semibold" style={{ color: tag.color }}>
                {tag.name}
              </span>
              <input
                type="number"
                min={0}
                className="w-20 border border-border-hi bg-ink-300 px-2 py-1 text-xs text-txt-1 outline-none"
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
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 lg:flex lg:flex-wrap lg:items-center">
        <Button
          size="sm"
          variant="primary"
          icon={<Refresh size={12} />}
          onClick={onApply}
          disabled={loading || bankTags.length === 0}
          className="w-full lg:w-auto"
        >
          {t("quiz.tagDistribApply")}
        </Button>
        <Button size="sm" variant="secondary" icon={<X size={13} />} onClick={onReset} className="w-full lg:w-auto">
          {t("examDraw.resetInputs")}
        </Button>
      </div>
    </div>
  );
}

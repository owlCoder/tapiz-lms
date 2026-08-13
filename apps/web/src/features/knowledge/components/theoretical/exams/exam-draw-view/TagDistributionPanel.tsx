import { Button } from "@tapizlabs/ui";
import { RefreshCw, X, Hash } from "@tapizlabs/ui";
import type { QuestionTagDto } from "../../../../models/QuestionBank";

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
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
      <div className="flex items-center gap-2.5 border-b border-border bg-ink-100 px-4 py-2.5">
        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-primary-300/30 bg-primary-300/8 text-primary-300">
          <Hash size={13} />
        </div>
        <span className="text-xs font-semibold text-txt-2">{t("quiz.tagDistribTitle")}</span>
      </div>

      <div className="space-y-4 p-4">
        {bankTags.length === 0 ? (
          <p className="text-xs text-txt-4">{t("banks.tags.empty")}</p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {bankTags.map((tag) => (
              <div key={tag.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-2 truncate text-xs font-semibold text-txt-1">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
                  <span className="truncate">{tag.name}</span>
                </span>
                <input
                  type="number"
                  min={0}
                  className="rounded-md h-8 w-16 shrink-0 border border-border bg-ink-200 px-2 text-center text-xs font-semibold text-txt-1 outline-none transition-colors focus:border-primary-300/40"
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

        <div className="grid grid-cols-2 gap-2 border-t border-border pt-3.5 lg:flex lg:flex-wrap lg:items-center">
          <Button
            size="sm"
            variant="primary"
            icon={<RefreshCw size={12} />}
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
    </div>
  );
}

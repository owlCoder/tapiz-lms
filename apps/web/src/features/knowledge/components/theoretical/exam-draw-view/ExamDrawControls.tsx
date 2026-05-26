import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Refresh } from "../../../../../shared/components/icons";
import type { QuestionBankSummaryDto, QuestionTagDto } from "../../../models/QuestionBank";

interface ExamDrawControlsProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  banks: QuestionBankSummaryDto[];
  activeBankId: number | null;
  activeBankQuestionCount: number;
  count: number;
  loading: boolean;
  hasDrawn: boolean;
  bankTags: QuestionTagDto[];
  onSelectBank: (bankId: number) => void;
  onCountChange: (value: number) => void;
  onDraw: () => void;
  onToggleTagDistribution: () => void;
}

export function ExamDrawControls({
  t,
  banks,
  activeBankId,
  activeBankQuestionCount,
  count,
  loading,
  hasDrawn,
  bankTags,
  onSelectBank,
  onCountChange,
  onDraw,
  onToggleTagDistribution,
}: ExamDrawControlsProps) {
  return (
    <div className="flex flex-wrap items-end gap-4 border border-border-hi bg-ink-300 p-4">
      <div className="flex min-w-44 flex-col gap-1">
        <label className="text-xs font-semibold uppercase tracking-wide text-txt-4">
          {t("examDraw.bankLabel")}
        </label>
        <select
          className="border border-border-hi bg-ink-200 px-3 py-2 text-sm text-txt-1"
          value={activeBankId ?? ""}
          onChange={(event) => onSelectBank(Number(event.target.value))}
        >
          {banks.map((bank) => (
            <option key={bank.id} value={bank.id}>
              {bank.name} ({t("examDraw.questionsCount", { count: bank.questionCount })})
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold uppercase tracking-wide text-txt-4">
          {t("examDraw.countLabel")}{" "}
          <span className="normal-case font-normal text-txt-4">
            ({t("examDraw.maxCount", { count: activeBankQuestionCount })})
          </span>
        </label>
        <input
          type="number"
          min={1}
          max={activeBankQuestionCount}
          value={count}
          onChange={(event) => onCountChange(Number(event.target.value))}
          className="w-24 border border-border-hi bg-ink-200 px-3 py-2 text-sm text-txt-1"
        />
      </div>

      <Button onClick={onDraw} disabled={loading || !activeBankId || activeBankQuestionCount === 0} className="flex items-center gap-2">
        <Refresh size={14} spinning={loading} />
        {hasDrawn ? t("examDraw.drawAgain") : t("examDraw.draw")}
      </Button>

      {bankTags.length > 0 && (
        <Button variant="secondary" size="sm" onClick={onToggleTagDistribution}>
          {t("quiz.byTags")}
        </Button>
      )}
    </div>
  );
}

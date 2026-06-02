import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Refresh, X } from "../../../../../shared/components/icons";
import type { QuestionBankSummaryDto } from "../../../models/QuestionBank";

interface ExamDrawControlsProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  banks: QuestionBankSummaryDto[];
  activeBankId: number | null;
  activeBankQuestionCount: number;
  count: number;
  loading: boolean;
  hasDrawn: boolean;
  onSelectBank: (bankId: number) => void;
  onCountChange: (value: number) => void;
  onDraw: () => void;
  onReset: () => void;
}

export function ExamDrawControls({
  t,
  banks,
  activeBankId,
  activeBankQuestionCount,
  count,
  loading,
  hasDrawn,
  onSelectBank,
  onCountChange,
  onDraw,
  onReset,
}: ExamDrawControlsProps) {
  return (
    <div className="flex flex-col gap-3 border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 p-4 lg:flex-row lg:items-end">
      <div className="flex flex-col gap-1 lg:flex-1">
        <label className="text-xs font-semibold uppercase tracking-wide text-txt-4">
          {t("examDraw.bankLabel")}
        </label>
        <select
          className="h-9 w-full border border-border-hi bg-ink-200 px-3 text-sm text-txt-1"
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

      <div className="flex flex-col gap-1 lg:w-32">
        <label className="text-xs font-semibold uppercase tracking-wide text-txt-4">
          {t("examDraw.countLabel")}
        </label>
        <input
          type="number"
          min={1}
          max={activeBankQuestionCount}
          value={count}
          onChange={(event) => onCountChange(Number(event.target.value))}
          className="h-9 w-full border border-border-hi bg-ink-200 px-3 text-sm text-txt-1"
        />
      </div>

      <div className="grid grid-cols-2 gap-2 lg:flex lg:gap-2 text-nowrap">
        <Button
          size="sm"
          icon={<Refresh size={13} spinning={loading} />}
          onClick={onDraw}
          disabled={loading || !activeBankId || activeBankQuestionCount === 0}
          className="w-full"
        >
          {hasDrawn ? t("examDraw.drawAgain") : t("examDraw.draw")}
        </Button>

        <Button
          size="sm"
          variant="secondary"
          icon={<X size={13} />}
          onClick={onReset}
          className="w-full"
        >
          {t("examDraw.resetInputs")}
        </Button>
      </div>
    </div>
  );
}

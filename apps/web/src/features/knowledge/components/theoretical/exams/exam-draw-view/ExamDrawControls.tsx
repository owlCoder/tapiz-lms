import { Button, Select } from "@tapizlabs/ui";
import { RefreshCw, X, Book } from "@tapizlabs/ui";
import type { QuestionBankSummaryDto } from "../../../../models/QuestionBank";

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
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
      <div className="flex items-center gap-2.5 border-b border-border bg-ink-100 px-4 py-2.5">
        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-primary-300/30 bg-primary-300/8 text-primary-300">
          <Book size={13} />
        </div>
        <span className="text-xs font-semibold text-txt-2">{t("examDraw.bankLabel")}</span>
      </div>

      <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-1.5 lg:flex-1">
          <Select
            className="rounded-lg h-10 w-full border border-border bg-ink-100 px-3 text-sm font-medium text-txt-1 outline-none transition-colors focus:border-primary-300/40"
            value={activeBankId ?? ""}
            onChange={(event) => onSelectBank(Number(event.target.value))}
          >
            {banks.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name} ({t("examDraw.questionsCount", { count: bank.questionCount })})
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1.5 lg:w-28">
          <label className="text-2xs font-semibold text-txt-4">
            {t("examDraw.countLabel")}
          </label>
          <input
            type="number"
            min={1}
            max={activeBankQuestionCount}
            value={count}
            onChange={(event) => onCountChange(Number(event.target.value))}
            className="rounded-lg h-10 w-full border border-border bg-ink-100 px-3 text-sm font-medium text-txt-1 outline-none transition-colors focus:border-primary-300/40"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 lg:flex lg:gap-2 text-nowrap">
          <Button
            size="sm"
            icon={<RefreshCw size={13} className={loading ? "animate-spin" : undefined} />}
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
    </div>
  );
}

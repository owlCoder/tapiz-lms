import { Button, FieldLabel, RefreshCw, Select, X } from "@tapizlabs/ui";
import type { ReactNode } from "react";
import type { QuestionBankSummaryDto } from "../../../../models/QuestionBank";

interface ExamDrawControlsProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  banks: QuestionBankSummaryDto[];
  activeBankId: number | null;
  activeBankQuestionCount: number;
  count: number;
  /** Off when the numbers come from the tags. */
  showCount: boolean;
  loading: boolean;
  hasDrawn: boolean;
  onSelectBank: (bankId: number) => void;
  onCountChange: (value: number) => void;
  onDraw: () => void;
  onReset: () => void;
  children?: ReactNode;
}

export function ExamDrawControls({
  t,
  banks,
  activeBankId,
  activeBankQuestionCount,
  count,
  showCount,
  loading,
  hasDrawn,
  onSelectBank,
  onCountChange,
  onDraw,
  onReset,
  children,
}: ExamDrawControlsProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="min-w-0">
          <FieldLabel htmlFor="draw-bank">{t("examDraw.bankLabel")}</FieldLabel>
          <Select id="draw-bank" value={activeBankId ?? ""} onChange={(event) => onSelectBank(Number(event.target.value))}>
            {banks.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name} ({t("examDraw.questionsCount", { count: bank.questionCount })})
              </option>
            ))}
          </Select>
        </div>
        {showCount && (
          <div>
            <FieldLabel htmlFor="draw-count">{t("examDraw.countLabel")}</FieldLabel>
            <input
              id="draw-count"
              type="number"
              inputMode="numeric"
              min={1}
              max={activeBankQuestionCount}
              value={count}
              onChange={(event) => onCountChange(Number(event.target.value))}
              className="input-field w-full"
            />
          </div>
        )}
      </div>

      {children}

      <div className="flex flex-wrap gap-2">
        <Button icon={<RefreshCw size={15} />} loading={loading} onClick={onDraw} disabled={!activeBankId || activeBankQuestionCount === 0}>
          {hasDrawn ? t("examDraw.drawAgain") : t("examDraw.draw")}
        </Button>
        <Button variant="secondary" icon={<X size={15} />} onClick={onReset}>
          {t("examDraw.resetInputs")}
        </Button>
      </div>
    </div>
  );
}

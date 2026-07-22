import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { formatCountdown } from "./quizAttemptUtils";

interface AttemptTopBarProps {
  title: string;
  answered: number;
  total: number;
  remaining: number | null;
  submitPending: boolean;
  onSubmit: () => void;
}

export function AttemptTopBar({
  title,
  answered,
  total,
  remaining,
  submitPending,
  onSubmit,
}: AttemptTopBarProps) {
  const { t } = useTranslation("knowledge");
  const lowTime = remaining !== null && remaining < 300;

  return (
    <div className="shrink-0 flex items-center justify-between border-b border-border/60 bg-ink-200 px-6 py-3">
      <div>
        <p className="font-display text-sm font-semibold text-txt-1">{title}</p>
        <p className="text-xs text-txt-4">{t("attempt.answered", { answered, total })}</p>
      </div>

      <div className="flex items-center gap-4">
        {remaining !== null && (
          <div
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 ${
              lowTime
                ? "border-warn/25 bg-warn/8 text-warn"
                : "border-border/60 bg-ink-300 text-txt-2"
            }`}
          >
            <Icon.Clock size={13} />
            <span className="text-sm font-bold">{formatCountdown(remaining)}</span>
          </div>
        )}

        <Button
          variant="primary"
          size="sm"
          icon={<Icon.Check size={13} />}
          loading={submitPending}
          onClick={onSubmit}
        >
          {t("attempt.submit")}
        </Button>
      </div>
    </div>
  );
}


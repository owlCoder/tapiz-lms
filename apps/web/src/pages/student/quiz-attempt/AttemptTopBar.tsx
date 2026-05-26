import { useTranslation } from "react-i18next";
import { Button } from "../../../shared/components/ui/forms/Button";
import * as Icon from "../../../shared/components/icons";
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
    <div className="shrink-0 flex items-center justify-between border-b border-b-[var(--color-border-hi)] bg-[var(--color-ink-200)] px-6 py-3">
      <div>
        <p className="text-sm font-semibold font-[var(--font-display)] text-[var(--color-txt-1)]">{title}</p>
        <p className="text-xs text-[var(--color-txt-4)]">{t("attempt.answered", { answered, total })}</p>
      </div>

      <div className="flex items-center gap-4">
        {remaining !== null && (
          <div
            className={`flex items-center gap-1.5 border px-3 py-1.5 ${
              lowTime
                ? "border-[var(--color-warn)] bg-[rgba(255,122,77,0.1)] text-[var(--color-warn)]"
                : "border-[var(--color-border-hi)] bg-[var(--color-ink-300)] text-[var(--color-txt-2)]"
            }`}
          >
            <Icon.Clock size={13} />
            <span className="text-sm font-mono font-bold">{formatCountdown(remaining)}</span>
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

import { Button, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";

interface AttemptErrorStateProps {
  error: string;
  onBack: () => void;
}

export function AttemptErrorState({ error, onBack }: AttemptErrorStateProps) {
  const { t } = useTranslation("knowledge");
  const isAttemptsExceeded = error.includes("sve pokušaje");

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-ink-100 p-4">
      <Surface radius="xl" padding="lg" className="w-full max-w-sm space-y-4 text-center">
        <span
          className={`mx-auto flex size-12 items-center justify-center rounded-xl border ${
            isAttemptsExceeded
              ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
              : "border-warn/25 bg-warn/8 text-warn"
          }`}
        >
          {isAttemptsExceeded ? <Icon.CheckSquare size={22} /> : <Icon.Info size={22} />}
        </span>
        <p className="text-sm font-semibold text-txt-1">
          {isAttemptsExceeded ? t("attempt.attemptsExceeded") : t("attempt.errorTitle")}
        </p>
        <p className="text-sm text-txt-3">{error}</p>
        <Button variant="secondary" icon={<Icon.ChevronLeft size={13} />} onClick={onBack}>
          {t("attempt.back")}
        </Button>
      </Surface>
    </div>
  );
}


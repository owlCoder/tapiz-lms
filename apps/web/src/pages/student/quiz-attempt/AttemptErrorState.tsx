import { Button } from "@tapizlabs/ui";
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
      <div
        className={`w-full max-w-sm space-y-4 border bg-ink-200 p-6 text-center border-border-hi ${
          isAttemptsExceeded ? "border-t-2 border-t-primary-300" : "border-t-2 border-t-warn"
        }`}
      >
        {isAttemptsExceeded ? (
          <Icon.CheckSquare size={28} className="mx-auto text-primary-300" />
        ) : (
          <Icon.Info size={28} className="mx-auto text-warn" />
        )}
        <p className="text-sm font-semibold text-txt-1">
          {isAttemptsExceeded ? t("attempt.attemptsExceeded") : t("attempt.errorTitle")}
        </p>
        <p className="text-sm text-txt-3">{error}</p>
        <Button variant="secondary" icon={<Icon.ChevronLeft size={13} />} onClick={onBack}>
          {t("attempt.back")}
        </Button>
      </div>
    </div>
  );
}


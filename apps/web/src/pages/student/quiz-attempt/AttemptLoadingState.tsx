import { useTranslation } from "react-i18next";
import { Spinner } from "../../../shared/components/ui/feedback/Spinner";

export function AttemptLoadingState() {
  const { t } = useTranslation("knowledge");

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[var(--color-ink-100)]">
      <div className="space-y-3 text-center">
        <Spinner />
        <p className="text-sm text-[var(--color-txt-3)]">{t("attempt.loading")}</p>
      </div>
    </div>
  );
}

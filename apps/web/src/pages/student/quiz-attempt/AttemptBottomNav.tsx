import { useTranslation } from "react-i18next";
import { Button } from "../../../shared/components/ui/forms/Button";
import * as Icon from "../../../shared/components/icons";

interface AttemptBottomNavProps {
  currentQ: number;
  totalQ: number;
  onPrevious: () => void;
  onNext: () => void;
}

export function AttemptBottomNav({ currentQ, totalQ, onPrevious, onNext }: AttemptBottomNavProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div className="shrink-0 flex items-center justify-between border-t border-t-[var(--color-border-hi)] bg-[var(--color-ink-200)] px-6 py-3">
      <Button
        variant="secondary"
        size="sm"
        icon={<Icon.ChevronLeft size={13} />}
        disabled={currentQ === 0}
        onClick={onPrevious}
      >
        {t("attempt.previous")}
      </Button>

      <span className="text-xs font-mono text-[var(--color-txt-4)]">
        {currentQ + 1} / {totalQ}
      </span>

      <Button
        variant="secondary"
        size="sm"
        iconRight={<Icon.ChevronRight size={13} />}
        disabled={currentQ === totalQ - 1}
        onClick={onNext}
      >
        {t("attempt.next")}
      </Button>
    </div>
  );
}

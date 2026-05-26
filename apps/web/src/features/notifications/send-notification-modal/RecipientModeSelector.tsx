import { useNamespace } from "../../../i18n/useNamespace";
import type { RecipientMode } from "./types";

interface RecipientModeSelectorProps {
  mode: RecipientMode;
  onChange: (mode: RecipientMode) => void;
}

const MODES: RecipientMode[] = ["all", "single"];

export function RecipientModeSelector({ mode, onChange }: RecipientModeSelectorProps) {
  const { t } = useNamespace("notifications");

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-txt-4)]">
        {t("modal.recipientLabel")}
      </p>
      <div className="flex gap-1.5">
        {MODES.map((currentMode) => {
          const isActive = mode === currentMode;
          return (
            <button
              key={currentMode}
              type="button"
              onClick={() => onChange(currentMode)}
              className={`border px-3 py-1.5 text-xs transition-colors duration-150 ${
                isActive
                  ? "border-[var(--color-primary-300)] bg-[rgba(94,231,255,0.08)] text-[var(--color-primary-300)]"
                  : "border-[var(--color-border-hi)] bg-[var(--color-ink-300)] text-[var(--color-txt-3)] hover:border-[var(--color-border)]"
              }`}
            >
              {currentMode === "all" ? t("modal.allStudents") : t("modal.individual")}
            </button>
          );
        })}
      </div>
    </div>
  );
}


import { Bell, X } from "../../../shared/components/icons";
import { useNamespace } from "../../../i18n/useNamespace";

interface SendNotificationHeaderProps {
  resolvedSubjectName: string;
  resolvedAcademicYear: string;
  onClose: () => void;
}

export function SendNotificationHeader({
  resolvedSubjectName,
  resolvedAcademicYear,
  onClose,
}: SendNotificationHeaderProps) {
  const { t } = useNamespace("notifications");

  return (
    <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.15)] bg-[rgba(94,231,255,0.08)] text-[var(--color-primary-300)]">
          <Bell size={16} />
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--color-txt-1)]">{t("modal.title")}</p>
          {resolvedSubjectName && (
            <p className="mt-0.5 font-mono text-[11px] text-[var(--color-txt-4)]">
              {resolvedSubjectName}
              {resolvedAcademicYear ? ` · ${resolvedAcademicYear}` : ""}
            </p>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="flex h-7 w-7 items-center justify-center text-[var(--color-txt-4)] transition-colors duration-150 hover:text-[var(--color-txt-2)]"
      >
        <X size={15} />
      </button>
    </div>
  );
}


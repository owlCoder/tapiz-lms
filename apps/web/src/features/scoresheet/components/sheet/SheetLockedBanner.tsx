import { LockIcon } from "../../../../shared/components/icons";
import { useNamespace } from "../../../../i18n/useNamespace";

export function SheetLockedBanner() {
  const { t } = useNamespace("scoresheet");
  return (
    <div className="flex items-center gap-2.5 px-4 py-3 text-sm font-medium border border-amber-300/60 bg-amber-50/60 text-amber-800 dark:border-amber-700/50 dark:bg-amber-900/20 dark:text-amber-300">
      <LockIcon size={14} className="shrink-0" />
      <span>{t("lockedBanner")}</span>
    </div>
  );
}

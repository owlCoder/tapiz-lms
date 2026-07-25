import { Compare, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface VersionDiffModalHeaderProps {
  title: string;
  subtitle: string;
  onClose: () => void;
}

export function VersionDiffModalHeader({ title, subtitle, onClose }: VersionDiffModalHeaderProps) {
  const { t } = useNamespace("scoresheet");
  return (
    <div className="flex min-h-18 shrink-0 items-center justify-between border-b border-border/60 px-5 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/8 text-primary-300">
          <Compare size={18} />
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-txt-1">{title}</h2>
          <p className="mt-0.5 text-xs-plus text-txt-3">{subtitle}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        title={t("close")}
        aria-label={t("close")}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-transparent bg-transparent text-txt-3 transition-colors hover:border-border-hi hover:bg-ink-300 hover:text-txt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/45"
      >
        <X size={16} />
      </button>
    </div>
  );
}

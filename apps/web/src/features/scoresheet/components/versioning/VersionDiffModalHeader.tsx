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
    <div className="flex shrink-0 items-center justify-between border-b border-border-hi px-5 py-3.5">
      <div className="flex min-w-0 items-center gap-2">
        <div className="border border-primary-300/20 bg-primary-300/10 p-1 text-primary-400">
          <Compare size={16} />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-txt-1">{title}</h2>
          <p className="text-[10px] text-txt-4">{subtitle}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        title={t("close")}
        aria-label={t("close")}
        className="border border-transparent bg-transparent p-1.5 text-txt-4 transition-colors hover:border-border-hi hover:bg-ink-400 hover:text-txt-1"
      >
        <X size={14} />
      </button>
    </div>
  );
}


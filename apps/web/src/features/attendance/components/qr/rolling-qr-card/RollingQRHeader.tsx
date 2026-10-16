import { Clock } from "@tapizlabs/ui";

type RollingQRHeaderProps = {
  sessionType?: string;
  sessionNumberLabel: string;
  fallbackLabel: string;
  headerTimerRef: React.RefObject<HTMLParagraphElement | null>;
};

export function RollingQRHeader({ sessionNumberLabel, sessionType, fallbackLabel, headerTimerRef }: RollingQRHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-txt-4">{fallbackLabel}</p>
        <h3 className="mt-1 truncate font-display text-lg font-semibold text-txt-1">{sessionNumberLabel}</h3>
        <p className="mt-1 truncate text-sm font-medium text-primary-300">{sessionType ?? fallbackLabel}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2 rounded-xl border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-3 py-2 text-txt-1">
        <Clock size={15} />
        <p ref={headerTimerRef} className="font-mono text-lg font-semibold tabular-nums" />
      </div>
    </div>
  );
}

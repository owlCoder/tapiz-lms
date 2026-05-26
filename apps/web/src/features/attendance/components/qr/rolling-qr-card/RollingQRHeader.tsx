type RollingQRHeaderProps = {
  sessionType?: string;
  sessionNumberLabel: string;
  fallbackLabel: string;
  headerTimerRef: React.RefObject<HTMLParagraphElement | null>;
};

export function RollingQRHeader({ sessionNumberLabel, sessionType, fallbackLabel, headerTimerRef }: RollingQRHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="space-y-0.5">
        <h3 className="text-lg font-bold text-gray-900">{sessionNumberLabel}</h3>
        <p className="-mt-0.5 font-mono text-xs text-primary-500">{sessionType ?? fallbackLabel}</p>
      </div>
      <div className="px-3 py-1.5 text-right">
        <p ref={headerTimerRef} className="font-mono text-2xl font-bold text-primary-600" />
      </div>
    </div>
  );
}

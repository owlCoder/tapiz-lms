import { useTranslation } from "react-i18next";

interface Props {
  presentCount: number;
  absentCount: number;
}

export function AttendanceDonutChart({ presentCount, absentCount }: Props) {
  const { t } = useTranslation("attendance");
  const total = presentCount + absentCount;
  if (total === 0) return null;

  const pct = total > 0 ? (presentCount / total) * 100 : 0;
  const r = 28;
  const circ = 2 * Math.PI * r;
  const presentDash = (pct / 100) * circ;
  const absentDash = circ - presentDash;

  return (
    <div className="px-4 pt-3 pb-1 flex items-center gap-4">
      <svg width="72" height="72" viewBox="0 0 72 72" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--color-ink-400)" strokeWidth="10" />
        {presentCount > 0 && (
          <circle cx="36" cy="36" r={r} fill="none" stroke="var(--color-good)" strokeWidth="10"
            strokeDasharray={`${presentDash} ${absentDash}`} strokeLinecap="butt" />
        )}
        {absentCount > 0 && presentCount > 0 && (
          <circle cx="36" cy="36" r={r} fill="none" stroke="var(--color-warn)" strokeWidth="10"
            strokeDasharray={`${absentDash} ${presentDash}`}
            strokeDashoffset={-presentDash} strokeLinecap="butt" />
        )}
        {presentCount === 0 && (
          <circle cx="36" cy="36" r={r} fill="none" stroke="var(--color-warn)" strokeWidth="10"
            strokeDasharray={`${circ} 0`} strokeLinecap="butt" />
        )}
      </svg>
      <div className="flex flex-col gap-1 text-xs">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: "var(--color-good)" }} />
          <span className="text-txt-2">{t("donut.present")}: <span className="font-semibold text-txt-1">{presentCount}</span></span>
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: "var(--color-warn)" }} />
          <span className="text-txt-2">{t("donut.absent")}: <span className="font-semibold text-txt-1">{absentCount}</span></span>
        </span>
        <span className="text-txt-3 mt-0.5">{pct.toFixed(0)}% {t("donut.present").toLowerCase()}</span>
      </div>
    </div>
  );
}

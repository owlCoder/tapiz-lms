import { Eye, EyeOff, Lock, Clock, WarningTriangle, CheckCircle } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CoursePreviewResult, CoursePreviewStatus } from "@tapizlabs/sdk/course-preview";
import { Sparkline } from "../../dashboard/components/Sparkline";

const CARDS: Array<{ status: CoursePreviewStatus; icon: typeof Eye; color: string }> = [
  { status: "visible", icon: Eye, color: "var(--color-good)" },
  { status: "locked", icon: Lock, color: "var(--color-warn)" },
  { status: "scheduled", icon: Clock, color: "var(--color-primary-300)" },
  { status: "expired", icon: CheckCircle, color: "var(--color-txt-4)" },
  { status: "hidden", icon: EyeOff, color: "var(--color-danger-300)" },
  { status: "mixed", icon: WarningTriangle, color: "var(--color-signal-400)" },
];

export function CoursePreviewSummary({ result }: { result: CoursePreviewResult }) {
  const { t } = useTranslation("coursePreview");
  const total = Object.values(result.summary).reduce((sum, value) => sum + value, 0) || 1;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {CARDS.map(({ status, icon: Icon, color }, index) => {
        const value = result.summary[status];
        const percentage = Math.round((value / total) * 100);
        return <article key={status} className="group rounded-2xl border border-border/60 bg-ink-200 p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary-300/25 animate-fade-in-up" style={{ animationDelay: `${index * 55}ms` }}><div className="flex items-start justify-between"><span className="grid size-9 place-items-center rounded-xl bg-ink-100" style={{ color }}><Icon size={16} /></span><Sparkline data={[0, value / 2, Math.max(1, value - 1), value]} color={color} /></div><p className="mt-4 font-display text-3xl font-semibold text-txt-1">{value}</p><p className="mt-1 text-xs font-semibold text-txt-3">{t(`status.${status}`)}</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-300"><span className="block h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(4, percentage)}%`, background: color }} /></div></article>;
      })}
    </div>
  );
}

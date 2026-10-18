import { useTranslation } from "react-i18next";

export function Badge({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-3xs font-semibold whitespace-nowrap`}
      style={{ background: `color-mix(in srgb, ${color} 10%, transparent)`, color }}
    >
      <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[0.5625rem] font-bold shrink-0" style={{ background: `color-mix(in srgb, ${color} 19%, transparent)` }}>
        {count}
      </span>
      {label}
    </span>
  );
}

export function ValuePill({ value, variant }: { value: string | null; variant: "old" | "new" }) {
  const { t } = useTranslation("scoresheet");
  if (value === null) {
    return <span className="text-3xs italic text-txt-4">{t("diff.emptyValue")}</span>;
  }
  if (variant === "old") {
    return (
      <span className="inline-block bg-warn/12 px-1.5 py-0.5 text-2xs text-warn line-through break-all max-w-full">
        {value}
      </span>
    );
  }
  return (
    <span className="inline-block bg-good/15 px-1.5 py-0.5 text-2xs font-semibold text-good break-all max-w-full">
      {value}
    </span>
  );
}

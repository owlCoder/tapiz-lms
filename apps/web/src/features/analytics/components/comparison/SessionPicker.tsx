import { ChevronDown } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  label: string;
  sessions: Array<{ id: number; sessionNumber: number; sessionType: string }>;
  value: number | null;
  onChange: (sessionId: number) => void;
  excludeId: number | null;
  colorClass?: string;
  className?: string;
}

export function SessionPicker({
  label,
  sessions,
  value,
  onChange,
  excludeId,
  colorClass = "text-gray-500",
  className = "min-w-0",
}: Props) {
  const { t } = useNamespace('analytics');
  const available = [...sessions]
    .filter((s) => s.id !== excludeId)
    .sort((a, b) => a.sessionNumber - b.sessionNumber);

  return (
    <div className={className}>
      <label className={`mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] ${colorClass}`}>{label}</label>
      <div className="relative">
        <select
          className="input-field w-full appearance-none pr-8 text-sm"
          value={value ?? ""}
          onChange={(e) => {
            const n = parseInt(e.target.value);
            if (!isNaN(n)) onChange(n);
          }}
        >
          <option value="">{t("compare.selectSession")}</option>
          {available.map((s) => (
            <option key={s.id} value={s.id}>
              {t("compare.sessionOption", { number: s.sessionNumber, type: s.sessionType })}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-txt-4" />
      </div>
    </div>
  );
}


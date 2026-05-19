import { ChevronDown } from "../../../../shared/components/icons";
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
      <label className={`block text-xs font-semibold mb-1.5 ${colorClass}`}>{label}</label>
      <div className="relative">
        <select
          className="input-field text-sm w-full appearance-none pr-8"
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
        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
    </div>
  );
}

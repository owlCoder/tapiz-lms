import { Select } from "@tapizlabs/ui";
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
  colorClass = "text-txt-2",
  className = "min-w-0",
}: Props) {
  const { t } = useNamespace('analytics');
  const available = [...sessions]
    .filter((s) => s.id !== excludeId)
    .sort((a, b) => a.sessionNumber - b.sessionNumber);

  return (
    <div className={className}>
      <label className={`mb-2 block text-xs font-semibold ${colorClass}`}>{label}</label>
        <Select
          className="w-full"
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
        </Select>
    </div>
  );
}

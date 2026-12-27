import { useTranslation } from "react-i18next";
import { Clock } from "@tapizlabs/ui";

interface TimeEntryProps {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
}

/** Times that deadlines and classes usually fall on. */
const PRESETS = [[8, 0], [12, 0], [18, 0], [23, 59]] as const;
const FIELD = "input-field w-14 text-center tabular-nums";

const pad = (value: number) => String(value).padStart(2, "0");
const clamp = (text: string, max: number) => Math.min(max, Number(text.replace(/\D/g, "").slice(-2)) || 0);

/** Hour and minute, typed or picked from the usual times. */
export function TimeEntry({ hour, minute, onChange }: TimeEntryProps) {
  const { t } = useTranslation("common");
  return (
    <div className="border-t border-border pt-3">
      <div className="flex items-center gap-2">
        <Clock size={16} className="text-txt-3" aria-hidden="true" />
        <input
          className={FIELD}
          inputMode="numeric"
          aria-label={t("datePicker.hour")}
          value={pad(hour)}
          onFocus={(event) => event.target.select()}
          onChange={(event) => onChange(clamp(event.target.value, 23), minute)}
        />
        <span className="font-semibold text-txt-2" aria-hidden="true">:</span>
        <input
          className={FIELD}
          inputMode="numeric"
          aria-label={t("datePicker.minute")}
          value={pad(minute)}
          onFocus={(event) => event.target.select()}
          onChange={(event) => onChange(hour, clamp(event.target.value, 59))}
        />
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {PRESETS.map(([h, m]) => (
          <button
            key={`${h}:${m}`}
            type="button"
            aria-pressed={h === hour && m === minute}
            onClick={() => onChange(h, m)}
            className={`h-8 rounded-lg border text-xs tabular-nums ${
              h === hour && m === minute
                ? "border-(--tapiz-accent) bg-(--tapiz-accent-soft) font-semibold text-txt-1"
                : "border-border text-txt-2 hover:bg-bg-soft"
            }`}
          >
            {pad(h)}:{pad(m)}
          </button>
        ))}
      </div>
    </div>
  );
}

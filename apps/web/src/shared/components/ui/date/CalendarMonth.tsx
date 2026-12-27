import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "@tapizlabs/ui";
import { dateLocale, daysInMonth, weekdayMon } from "../../../../utils/date";
import { dayKey, type DateParts } from "./dateValue";

interface CalendarMonthProps {
  selected: DateParts | null;
  /** `YYYY-MM-DD`; earlier days cannot be picked. */
  minDay?: string;
  onPick: (year: number, month: number, day: number) => void;
}

const NAV = "inline-flex size-8 items-center justify-center rounded-lg text-txt-2 hover:bg-bg-soft hover:text-txt-1";

/** One month of days, Monday first. */
export function CalendarMonth({ selected, minDay, onPick }: CalendarMonthProps) {
  const { t } = useTranslation("common");
  const now = new Date();
  const todayKey = dayKey(now.getFullYear(), now.getMonth(), now.getDate());
  const selectedKey = selected ? dayKey(selected.year, selected.month, selected.day) : null;
  const [view, setView] = useState(() => new Date(selected?.year ?? now.getFullYear(), selected?.month ?? now.getMonth(), 1));
  const year = view.getFullYear();
  const month = view.getMonth();
  const locale = dateLocale();
  // 1 January 2024 was a Monday.
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: "narrow" }));
  const shift = (by: number) => setView(new Date(year, month + by, 1));

  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" className={NAV} aria-label={t("datePicker.prevMonth")} onClick={() => shift(-1)}>
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <span className="text-sm font-semibold text-txt-1 first-letter:uppercase" aria-live="polite">
          {view.toLocaleDateString(locale, { month: "long", year: "numeric" })}
        </span>
        <button type="button" className={NAV} aria-label={t("datePicker.nextMonth")} onClick={() => shift(1)}>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-0.5 text-center">
        {weekdays.map((label, i) => (
          <span key={i} className="py-1 text-2xs font-semibold text-txt-4 uppercase" aria-hidden="true">{label}</span>
        ))}
        {Array.from({ length: weekdayMon(view) }, (_, i) => <span key={`pad-${i}`} />)}
        {Array.from({ length: daysInMonth(year, month) }, (_, i) => {
          const key = dayKey(year, month, i + 1);
          const isSelected = key === selectedKey;
          return (
            <button
              key={key}
              type="button"
              data-day={key}
              disabled={!!minDay && key < minDay}
              aria-pressed={isSelected}
              aria-current={key === todayKey ? "date" : undefined}
              onClick={() => onPick(year, month, i + 1)}
              className={`mx-auto inline-flex size-9 items-center justify-center rounded-lg text-sm tabular-nums disabled:cursor-not-allowed disabled:opacity-30 ${
                isSelected
                  ? "bg-(--tapiz-accent) font-semibold text-(--tapiz-on-accent)"
                  : key === todayKey
                    ? "border border-(--tapiz-accent) font-semibold text-txt-1 enabled:hover:bg-bg-soft"
                    : "text-txt-1 enabled:hover:bg-bg-soft"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

import { useState } from "react";
import { Button, CalendarMonth, ChevronDown, ChevronUp, EmptyState, Panel, Plus } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { entryColor, type CalendarEntry } from "../models/calendarEntries";
import type { AcademicCalendarCategory } from "../types";
import { CalendarEntryRow } from "./CalendarEntryRow";

interface CalendarEntryListProps {
  entries: CalendarEntry[];
  categories: AcademicCalendarCategory[];
  categoryLabel: (entry: CalendarEntry) => string;
  today: string;
  canManage: boolean;
  onShow: (entry: CalendarEntry) => void;
  onEdit: (entry: CalendarEntry) => void;
  onCreate: () => void;
}

/** What is on now and what comes next; what is over waits behind a button. */
export function CalendarEntryList({ entries, categories, categoryLabel, today, canManage, onShow, onEdit, onCreate }: CalendarEntryListProps) {
  const { t } = useNamespace("common");
  const [showPast, setShowPast] = useState(false);
  const current = entries.filter((entry) => entry.to >= today);
  const past = entries.filter((entry) => entry.to < today);
  const row = (entry: CalendarEntry) => (
    <CalendarEntryRow
      key={entry.id}
      entry={entry}
      color={entryColor(entry, categories)}
      categoryLabel={categoryLabel(entry)}
      today={today}
      canManage={canManage}
      onShow={onShow}
      onEdit={onEdit}
    />
  );

  return (
    <Panel title={t("academicCalendar.listTitle")} icon={<CalendarMonth size={16} />} count={entries.length || undefined}>
      {entries.length === 0 ? (
        <EmptyState
          size="compact"
          surface={false}
          icon={<CalendarMonth size={22} />}
          title={t("academicCalendar.emptyTitle")}
          description={t(canManage ? "academicCalendar.emptyManager" : "academicCalendar.emptyReadOnly")}
          action={canManage ? <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={onCreate}>{t("academicCalendar.addEntry")}</Button> : undefined}
        />
      ) : (
        <>
          <ul>{current.map(row)}</ul>
          {past.length > 0 && (
            <>
              <div className="border-t border-(--tapiz-card-border) p-2">
                <Button size="sm" variant="ghost" fullWidth aria-expanded={showPast} icon={showPast ? <ChevronUp size={14} /> : <ChevronDown size={14} />} onClick={() => setShowPast((value) => !value)}>
                  {t("academicCalendar.past", { count: past.length })}
                </Button>
              </div>
              {showPast && <ul className="opacity-70">{past.map(row)}</ul>}
            </>
          )}
        </>
      )}
    </Panel>
  );
}

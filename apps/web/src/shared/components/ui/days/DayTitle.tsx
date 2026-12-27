import type { ReactNode } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";

interface DayTitleProps {
  now: Date;
  firstName: string;
  /** Said after the date, such as the institution. */
  detail?: string;
  /** The actions of the day. */
  children: ReactNode;
}

/** One line: who, when, and the actions of the day. */
export function DayTitle({ now, firstName, detail, children }: DayTitleProps) {
  const { t } = useNamespace("dashboard");
  const hour = now.getHours();
  const greeting = t(hour >= 6 && hour < 12 ? "greetings.morning" : hour < 20 ? "greetings.afternoon" : "greetings.evening");
  const date = now.toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div data-help="title" className="min-w-0 flex-1 basis-64">
        <h1 className="text-2xl font-bold tracking-tight text-txt-1">{greeting}, {firstName}</h1>
        <p className="text-sm text-txt-3 first-letter:uppercase">{detail ? `${date} · ${detail}` : date}</p>
      </div>
      <div data-help="actions" className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

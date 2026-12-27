import { dateLocale } from "../../../utils/date";

interface ChangeValueProps {
  label: string;
  before: string | null;
  after: string | null;
  date?: boolean;
}

/** A value of the published subject and, when the draft differs, the new one. */
export function ChangeValue({ label, before, after, date = false }: ChangeValueProps) {
  const render = (value: string | null) => {
    if (value === null) return "-";
    return date ? new Intl.DateTimeFormat(dateLocale(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : value;
  };
  const changed = before !== after;

  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-txt-3">{label}</dt>
      <dd className="flex flex-wrap items-center gap-x-1.5 text-sm">
        <span className={changed ? "text-txt-3 line-through" : "text-txt-2"}>{render(before)}</span>
        {changed && <span className="font-semibold text-txt-1">{render(after)}</span>}
      </dd>
    </div>
  );
}

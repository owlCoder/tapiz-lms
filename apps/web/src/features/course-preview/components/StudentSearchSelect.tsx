import { useState } from "react";
import { Check, Search } from "@tapizlabs/ui";
import type { CoursePreviewViewer } from "@tapizlabs/sdk/course-preview";
import { useNamespace } from "../../../i18n/useNamespace";
import { matchesQuery } from "../../../utils/search";

const SHOWN = 20;

interface StudentSearchSelectProps {
  students: CoursePreviewViewer[];
  value: string;
  onChange: (value: string) => void;
}

/** A student picked by typing a part of the name or index number. */
export function StudentSearchSelect({ students, value, onChange }: StudentSearchSelectProps) {
  const { t } = useNamespace("coursePreview");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = students.find((student) => String(student.id) === value);
  const found = query.trim() ? students.filter((student) => matchesQuery(query.trim(), student.label)) : students;
  const shown = found.slice(0, SHOWN);

  return (
    <div className="relative">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-txt-3" />
      <input
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-label={t("controls.student")}
        value={open ? query : (selected?.label ?? "")}
        placeholder={t("controls.studentSearch")}
        onFocus={() => { setQuery(""); setOpen(true); }}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        className="input-field w-full pl-9"
      />
      {open && (
        <div role="listbox" className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-border bg-ink-200 p-1 shadow-(--tapiz-overlay-shadow)">
          {shown.length === 0 && <p className="px-3 py-4 text-center text-sm text-txt-3">{t("controls.noMatch")}</p>}
          {shown.map((student) => {
            const active = String(student.id) === value;
            return (
              <button
                key={student.id}
                type="button"
                role="option"
                aria-selected={active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => { onChange(String(student.id)); setOpen(false); }}
                className={`flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${active ? "bg-ink-300 font-semibold text-txt-1" : "text-txt-2 hover:bg-ink-300"}`}
              >
                <span className="min-w-0 flex-1 truncate">{student.label}</span>
                {active && <Check size={14} />}
              </button>
            );
          })}
          {found.length > shown.length && <p className="border-t border-border px-3 py-2 text-center text-xs text-txt-3">{t("controls.more", { value: found.length })}</p>}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from "react";
import { Check, Search, User } from "@tapizlabs/ui";
import type { CoursePreviewViewer } from "@tapizlabs/sdk/course-preview";

export function StudentSearchSelect({ students, value, onChange, placeholder }: {
  students: CoursePreviewViewer[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const selected = students.find((student) => String(student.id) === value);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return students.slice(0, 12);
    return students.filter((student) => student.label.toLocaleLowerCase().includes(normalized)).slice(0, 20);
  }, [query, students]);

  return (
    <div className="relative">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-txt-4" />
      <input
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        value={open ? query : (selected?.label ?? "")}
        placeholder={placeholder}
        onFocus={() => { setQuery(""); setOpen(true); }}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        className="h-10 w-full rounded-lg border border-border bg-ink-200 py-2 pl-9 pr-3 text-xs-plus text-txt-1 outline-none transition placeholder:text-txt-4 focus:border-primary-300 focus:ring-2 focus:ring-primary-300/15"
      />
      {open ? (
        <div role="listbox" className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-border/70 bg-ink-200 p-1.5 shadow-xl">
          {filtered.length ? filtered.map((student) => {
            const active = String(student.id) === value;
            return <button key={student.id} type="button" role="option" aria-selected={active} onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(String(student.id)); setOpen(false); setQuery(""); }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${active ? "bg-primary-300/10 text-primary-300" : "text-txt-2 hover:bg-ink-300"}`}><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink-100"><User size={14} /></span><span className="min-w-0 flex-1 truncate text-xs-plus font-medium">{student.label}</span>{active ? <Check size={14} /> : null}</button>;
          }) : <p className="px-3 py-6 text-center text-xs text-txt-4">{placeholder}</p>}
          {students.length > filtered.length ? <p className="border-t border-border/50 px-3 py-2 text-center text-2xs text-txt-4">{students.length} · kucajte ime ili broj indeksa</p> : null}
        </div>
      ) : null}
    </div>
  );
}

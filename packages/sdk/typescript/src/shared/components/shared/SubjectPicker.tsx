import { useMemo, useState } from "react";
import { Button, Check, ChevronDown, Grid, Search } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../models/Subject";

interface SubjectPickerProps {
  subjects: Subject[];
  selectedId: number | null;
  onSelect: (subjectId: number) => void;
  className?: string;
}

export function SubjectPicker({
  subjects,
  selectedId,
  onSelect,
  className = "",
}: SubjectPickerProps) {
  const { t } = useNamespace("subjects");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === selectedId) ?? subjects[0] ?? null,
    [selectedId, subjects],
  );

  const filteredSubjects = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return subjects;

    return subjects.filter((subject) => {
      const haystack = [
        subject.name,
        subject.code,
        subject.academicYear,
        subject.smer,
      ].join(" ").toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [query, subjects]);

  if (subjects.length === 0 || !selectedSubject) return null;

  return (
    <div className={`w-full space-y-3 ${className}`.trim()}>
      <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.16)] bg-[rgba(94,231,255,0.08)] text-primary-300">
              <Grid size={16} />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-txt-4">
                {t("selector.activeLabel")}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <p className="min-w-0 truncate text-sm font-semibold text-txt-1 sm:text-base">
                  {selectedSubject.name}
                </p>
                <span className="text-xs font-mono text-txt-4">
                  {selectedSubject.academicYear}
                </span>
              </div>
            </div>
          </div>

          <Button
            variant={open ? "secondary" : "primary"}
            size="sm"
            className="shrink-0 whitespace-nowrap"
            iconRight={<ChevronDown size={12} className={open ? "rotate-180 transition-transform" : "transition-transform"} />}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? t("selector.close") : t("selector.change")}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="space-y-3 border border-border-hi bg-ink-300 p-3 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-sm font-semibold text-txt-1">
              {t("selector.pickTitle")}
            </p>

            <label className="relative w-full lg:w-80">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary-300" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("selector.searchPlaceholder")}
                className="input-field w-full pl-9 text-sm"
              />
            </label>
          </div>

          {filteredSubjects.length === 0 ? (
            <div className="border border-dashed border-border-hi px-4 py-8 text-center text-sm text-txt-4">
              {t("selector.noResults")}
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto pr-1">
              <div className="grid gap-2 xl:grid-cols-2">
                {filteredSubjects.map((subject) => {
                  const active = subject.id === selectedSubject.id;

                  return (
                    <button
                      key={subject.id}
                      type="button"
                      onClick={() => {
                        onSelect(subject.id);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`flex min-w-0 items-start justify-between gap-3 border px-3 py-3 text-left transition-colors ${
                        active
                          ? "border-primary-300 bg-[rgba(94,231,255,0.08)]"
                          : "border-border-hi bg-ink-400 hover:border-primary-300"
                      }`}
                    >
                      <div className="min-w-0">
                        {subject.code ? (
                          <p className="mb-1 text-xs font-mono text-primary-300">
                            {subject.code}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <p className={`min-w-0 truncate text-sm font-semibold ${active ? "text-primary-300" : "text-txt-1"}`}>
                            {subject.name}
                          </p>
                          <span className="text-xs font-mono text-txt-4">
                            {subject.academicYear}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {active ? (
                          <span className="flex h-8 w-8 items-center justify-center border border-primary-300 bg-[rgba(94,231,255,0.08)] text-primary-300">
                            <Check size={14} />
                          </span>
                        ) : (
                          <span className="block h-8 w-8 border border-border-hi bg-ink-300" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

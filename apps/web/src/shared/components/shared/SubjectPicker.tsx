import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Button,
  Check,
  EmptyState,
  Grid,
  Repeat,
  SearchInput,
  SidePanel,
  Surface,
} from "@tapizlabs/ui";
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
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const storageKey = `tapiz:subject-picker:${location.pathname}`;

  const selectedSubject = useMemo(
    () =>
      subjects.find((subject) => subject.id === selectedId) ??
      subjects[0] ??
      null,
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
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [query, subjects]);

  useEffect(() => {
    if (typeof window === "undefined" || subjects.length === 0) return;

    const storedId = Number(window.localStorage.getItem(storageKey));
    const storedSubject = Number.isInteger(storedId)
      ? subjects.find((subject) => subject.id === storedId)
      : undefined;

    // Parent pages often use the first subject as a rendering fallback while the
    // controlled value is still null. Restore the page-specific choice before
    // that fallback becomes the user's effective selection.
    if (storedSubject && selectedId !== storedSubject.id) {
      onSelect(storedSubject.id);
      return;
    }

    if (
      selectedId !== null &&
      subjects.some((subject) => subject.id === selectedId)
    ) {
      window.localStorage.setItem(storageKey, String(selectedId));
    }
  }, [onSelect, selectedId, storageKey, subjects]);

  if (subjects.length === 0 || !selectedSubject) return null;

  const closePanel = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <div className={`w-full ${className}`.trim()}>
      <Surface padding="md" className="relative overflow-hidden">
        <Grid
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rotate-12 text-primary-300 opacity-[0.055]"
        />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/16 bg-primary-300/8 text-primary-300">
              <Grid size={16} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-semibold text-txt-4">
                {t("selector.activeLabel")}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <p className="min-w-0 truncate text-sm font-semibold text-txt-1 sm:text-base">
                  {selectedSubject.name}
                </p>
                <span className="text-xs text-txt-4">
                  {selectedSubject.academicYear}
                </span>
              </div>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            iconRight={<Repeat size={12} />}
            onClick={() => setOpen(true)}
          >
            {t("selector.change")}
          </Button>
        </div>
      </Surface>

      <SidePanel
        isOpen={open}
        onClose={closePanel}
        title={t("selector.pickTitle")}
        icon={<Grid size={18} className="text-primary-300" />}
        closeLabel={t("selector.close")}
      >
        <div className="space-y-3">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={t("selector.searchPlaceholder")}
            wrapperClassName="w-full"
          />

          {filteredSubjects.length === 0 ? (
            <EmptyState
              glyph="search"
              icon={<Grid size={20} />}
              message={t("selector.noResults")}
            />
          ) : (
            <div className="flex flex-col gap-2">
              {filteredSubjects.map((subject) => {
                const active = subject.id === selectedSubject.id;

                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => {
                      window.localStorage.setItem(
                        storageKey,
                        String(subject.id),
                      );
                      onSelect(subject.id);
                      closePanel();
                    }}
                    className={`flex min-w-0 items-start justify-between gap-3 rounded-lg border px-3 py-3 text-left transition-colors ${
                      active
                        ? "border-primary-300 bg-primary-300/8"
                        : "border-border bg-ink-200 hover:border-primary-300/30 hover:bg-primary-300/8"
                    }`}
                  >
                    <div className="min-w-0">
                      {subject.code ? (
                        <p className="mb-1 text-xs text-primary-300">
                          {subject.code}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <p
                          className={`min-w-0 truncate text-sm font-semibold ${active ? "text-primary-300" : "text-txt-1"}`}
                        >
                          {subject.name}
                        </p>
                        <span className="text-xs text-txt-4">
                          {subject.academicYear}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {active ? (
                        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-primary-300 bg-primary-300/8 text-primary-300">
                          <Check size={14} />
                        </span>
                      ) : (
                        <span className="block h-8 w-8 rounded-md border border-border-hi bg-ink-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </SidePanel>
    </div>
  );
}

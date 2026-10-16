import { useEffect, useMemo, useRef } from "react";
import { X } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { Book, Trash } from "@tapizlabs/ui";
import { adminInputClass as inputClassName } from "../../../admin";
import type { FMDepartmentSubject } from "@tapizlabs/sdk/faculty-manager";

interface FMSubjectDepartmentPanelProps {
  selectedDepartmentId: number;
  searchPlaceholder: string;
  emptyLabel: string;
  unassignLabel: string;
  subjects: FMDepartmentSubject[];
  searchInput: string;
  searchOpen: boolean;
  assigning: boolean;
  onSearchInputChange: (value: string) => void;
  onSearchOpenChange: (value: boolean) => void;
  onClearSearch: () => void;
  onAssignSubject: (subjectId: number) => void;
  onUnassignSubject: (subjectId: number) => void;
}

export function FMSubjectDepartmentPanel({
  selectedDepartmentId,
  searchPlaceholder,
  emptyLabel,
  unassignLabel,
  subjects,
  searchInput,
  searchOpen,
  assigning,
  onSearchInputChange,
  onSearchOpenChange,
  onClearSearch,
  onAssignSubject,
  onUnassignSubject,
}: FMSubjectDepartmentPanelProps) {
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        onSearchOpenChange(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onSearchOpenChange]);

  const deptSubjects = useMemo(
    () => subjects.filter((subject) => subject.departmentId === selectedDepartmentId),
    [subjects, selectedDepartmentId]
  );
  const unassignedSubjects = useMemo(
    () => subjects.filter((subject) => subject.departmentId !== selectedDepartmentId),
    [subjects, selectedDepartmentId]
  );
  const searchFiltered = useMemo(() => {
    if (!searchInput.trim()) return [];
    const query = searchInput.toLowerCase();
    return unassignedSubjects.filter(
      (subject) =>
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query)
    );
  }, [searchInput, unassignedSubjects]);

  return (
    <section className="animate-fade-in-up">
      <div className="space-y-4">
        <div ref={searchRef} className="relative">
          <input
            type="text"
            className={inputClassName}
            value={searchInput}
            placeholder={searchPlaceholder}
            onChange={(event) => {
              onSearchInputChange(event.target.value);
              onSearchOpenChange(true);
            }}
            onFocus={() => searchInput.trim() && onSearchOpenChange(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onSearchOpenChange(false);
            }}
            autoComplete="off"
          />
          {searchInput && (
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                onClearSearch();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-txt-4 transition-colors hover:text-txt-2"
            >
              <X size={14} />
            </button>
          )}
          {searchOpen && searchFiltered.length > 0 && (
            <ul className="rounded-lg absolute z-50 mt-1 max-h-52 w-full overflow-y-auto border border-border/60 bg-ink-100 shadow-lg">
              {searchFiltered.map((subject) => (
                <li
                  key={subject.id}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    onSearchOpenChange(false);
                    onSearchInputChange("");
                    onAssignSubject(subject.id);
                  }}
                  className="flex cursor-pointer items-center gap-3 border-b border-border/60 px-3 py-2.5 hover:bg-ink-300 last:border-b-0"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-bg-surface-muted) text-txt-2">
                    <Book size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs-plus font-semibold text-txt-1">{subject.name}</p>
                    <p className="truncate text-xs text-txt-4">{subject.code}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {deptSubjects.length === 0 ? (
          <p className="py-4 text-center text-sm text-txt-4">{emptyLabel}</p>
        ) : (
          <div className="space-y-1">
            {deptSubjects.map((subject) => (
              <div key={subject.id} className="rounded-lg flex items-center justify-between gap-2 border border-border/60 bg-ink-100 px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-bg-surface-muted) text-txt-2">
                    <Book size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs-plus font-semibold text-txt-1">{subject.name}</p>
                    <p className="truncate text-xs text-txt-4">{subject.code}</p>
                  </div>
                </div>
                <Button
                  variant="outline-danger"
                  size="xs"
                  icon={<Trash size={12} />}
                  loading={assigning}
                  onClick={() => onUnassignSubject(subject.id)}
                >
                  {unassignLabel}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

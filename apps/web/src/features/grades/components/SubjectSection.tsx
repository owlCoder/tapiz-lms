// Grouped section showing a subject's score sheets for the student grades view.
import { useState } from "react";
import { StudentSubjectWithSheets } from "../../../features/scoresheet";
import { ChevronDown, Table } from "@tapizlabs/ui";
import { SheetCard } from "./SheetCard";

interface SubjectSectionProps {
  item: StudentSubjectWithSheets;
  focusedSheetId?: number | null;
}

export function SubjectSection({ item, focusedSheetId }: SubjectSectionProps) {
  const [manuallyOpen, setManuallyOpen] = useState(true);
  const isFocused = focusedSheetId !== null && focusedSheetId !== undefined && item.sheets.some((sheet) => sheet.id === focusedSheetId);
  const open = manuallyOpen || isFocused;

  return (
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setManuallyOpen((v) => !v)}
        className="group flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-ink-100/35 sm:p-5"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
          <Table size={18} />
        </span>
        <span className="min-w-0">
          <span className="inline-flex rounded-md bg-primary-300/10 px-2 py-0.5 text-2xs font-semibold text-primary-300">
            {item.subject.code}
          </span>
          <span className="mt-1 block truncate text-base font-semibold text-txt-1">{item.subject.name}</span>
        </span>
        <span className="ml-auto inline-flex min-w-8 items-center justify-center rounded-full border border-border/60 bg-ink-300/35 px-2.5 py-1 text-xs font-semibold text-txt-3">
          {item.sheets.length}
        </span>
        <ChevronDown
          size={16}
          className={`text-txt-4 transition-transform duration-200 ${open ? "" : "-rotate-90"}`}
        />
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-4 border-t border-border/45 bg-ink-100/20 p-4 sm:p-5">
            {item.sheets.map((sheet) => (
              <SheetCard key={sheet.id} sheetId={sheet.id} focused={sheet.id === focusedSheetId} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

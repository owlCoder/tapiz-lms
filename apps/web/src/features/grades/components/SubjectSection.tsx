// Grouped section showing a subject's score sheets for the student grades view.
import { useState } from "react";
import { StudentSubjectWithSheets } from "../../../features/scoresheet";
import { ChevronDown, ChevronUp } from "@tapizlabs/ui";
import { SheetCard } from "./SheetCard";

interface SubjectSectionProps {
  item: StudentSubjectWithSheets;
  focusedSheetId?: number | null;
}

export function SubjectSection({ item, focusedSheetId }: SubjectSectionProps) {
  const [manuallyOpen, setManuallyOpen] = useState(true);
  const isFocused = focusedSheetId !== null && focusedSheetId !== undefined && item.sheets.some((sheet) => sheet.id === focusedSheetId);
  const open = manuallyOpen || isFocused;

  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <section>
      <h2>
        <button type="button" aria-expanded={open} onClick={() => setManuallyOpen((value) => !value)} className="flex min-h-11 w-full cursor-pointer items-center gap-2 text-left">
          <span className="min-w-0 flex-1 truncate text-lg font-bold text-txt-1">{item.subject.name}</span>
          <span className="rounded-md bg-(--tapiz-bg-surface-muted) px-2 py-0.5 font-mono text-2xs font-semibold text-txt-2">{item.subject.code}</span>
          <Chevron size={16} aria-hidden className="shrink-0 text-txt-4" />
        </button>
      </h2>
      {open && (
        <div className="mt-2 space-y-3">
          {item.sheets.map((sheet) => (
            <SheetCard key={sheet.id} sheetId={sheet.id} focused={sheet.id === focusedSheetId} />
          ))}
        </div>
      )}
    </section>
  );
}

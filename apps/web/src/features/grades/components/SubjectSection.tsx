// Grouped section showing a subject's score sheets for the student grades view.
import { useState } from "react";
import { StudentSubjectWithSheets } from "../../../features/scoresheet";
import { ChevronDown } from "@tapizlabs/ui";
import { SheetCard } from "./SheetCard";

interface SubjectSectionProps {
  item: StudentSubjectWithSheets;
}

export function SubjectSection({ item }: SubjectSectionProps) {
  const [open, setOpen] = useState(true);

  return (
    <div className="space-y-3">
      {}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 text-left group"
      >
        <span className="text-xs bg-primary-300/15 text-primary-300/80 px-2 py-0.5 rounded font-semibold">
          {item.subject.code}
        </span>
        <span className="text-sm font-semibold ">{item.subject.name}</span>
        <span className="text-xs text-primary-400 mr-1">{item.sheets.length} {item.sheets.length === 1 ? "tabela" : "tabele"}</span>
        <ChevronDown
          size={14}
          className={`text-txt-3 transition-transform duration-200 ${open ? "" : "-rotate-90"}`}
        />
      </button>

      {}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-3 pl-1 pb-0.5">
            {item.sheets.map((sheet) => (
              <SheetCard key={sheet.id} sheetId={sheet.id} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}



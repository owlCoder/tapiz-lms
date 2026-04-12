import { useState } from "react";
import { StudentSubjectWithSheets } from "../../hooks/useQueries";
import { ChevronDown } from "../icons";
import { SheetCard } from "./SheetCard";

interface SubjectSectionProps {
  item: StudentSubjectWithSheets;
}

export function SubjectSection({ item }: SubjectSectionProps) {
  const [open, setOpen] = useState(true);

  return (
    <div className="space-y-3">
      {/* Subject header — clickable to collapse */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 text-left group"
      >
        <span className="font-mono text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded font-semibold">
          {item.subject.code}
        </span>
        <span className="text-sm font-semibold text-gray-900 flex-1">{item.subject.name}</span>
        <span className="text-xs text-gray-400 mr-1">{item.sheets.length} {item.sheets.length === 1 ? "tabela" : "tabele"}</span>
        <ChevronDown
          size={14}
          className={`text-gray-400 transition-transform duration-200 ${open ? "" : "-rotate-90"}`}
        />
      </button>

      {/* Sheet cards */}
      {open && (
        <div className="space-y-3 pl-1">
          {item.sheets.map((sheet) => (
            <SheetCard key={sheet.id} sheetId={sheet.id} />
          ))}
        </div>
      )}
    </div>
  );
}
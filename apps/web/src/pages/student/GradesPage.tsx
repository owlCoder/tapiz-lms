import { useState, useMemo } from "react";
import Layout from "../../components/Layout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import * as Icon from "../../components/icons";
import {
  useStudentScoreSubjects,
  useStudentSheetView,
  type StudentSubjectWithSheets,
} from "../../hooks/useQueries";

// ─── Score bar — visual fill for numeric columns with maxPoints ───────────────

function ScoreBar({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const color =
    pct >= 80 ? "bg-emerald-500" :
    pct >= 60 ? "bg-primary-500" :
    pct >= 40 ? "bg-amber-400"   : "bg-red-400";
  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-1.5 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[10px] text-gray-400 w-8 text-right shrink-0">{pct}%</span>
    </div>
  );
}

// ─── Single sheet card ────────────────────────────────────────────────────────

function SheetCard({ sheetId }: { sheetId: number }) {
  const { data: sheet, isLoading } = useStudentSheetView(sheetId);

  if (isLoading) {
    return (
      <div className="card space-y-3">
        <Skeleton className="h-4 w-48" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-50 rounded-xl p-3 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-6 w-12" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!sheet) return null;

  const { row, columns } = sheet;

  return (
    <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Sheet header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">{sheet.sheetName}</p>
          <p className="text-xs text-gray-400">{sheet.academicYear}</p>
        </div>
        {row ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            <Icon.Check size={11} /> Evidentirani poeni
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
            Čeka se unos
          </span>
        )}
      </div>

      {/* No row yet */}
      {!row && (
        <p className="text-sm text-gray-400 text-center py-4">
          Asistent još nije uneo vaše poene u ovu tabelu.
        </p>
      )}

      {/* Score grid */}
      {row && columns.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {columns.map((col) => {
            const raw = row.computedCells[col.id] ?? "";
            const num = parseFloat(raw);
            const hasValue = raw !== "" && raw !== "0" || col.type === "text";
            const isNumeric = col.type !== "text" && !isNaN(num);

            // Choose icon based on column type
            const ColIcon = col.type === "number" ? Icon.NumberIcon :
                col.type === "text" ? Icon.TextIcon :
                col.type === "formula" ? Icon.FormulaIcon : Icon.Table;

            return (
              <div key={col.id} className={`rounded-xl p-3 border transition-colors ${hasValue ? "bg-white border-gray-200" : "bg-gray-50 border-gray-100"}`}>
                <div className="flex items-center gap-2 mb-1">
                  <ColIcon size={14} className="text-gray-400" />
                  <p className="text-[11px] font-medium text-gray-500 truncate">{col.name}</p>
                </div>
                <p className={`text-xl font-bold ${hasValue ? "text-gray-900" : "text-gray-300"}`}>
                  {isNumeric && raw !== "" && (
                    <>
                      {Number.isInteger(num) ? num : num.toFixed(2)}
                      {col.maxPoints && <span className="text-xs font-normal text-gray-400 ml-1">/ {col.maxPoints}</span>}
                    </>
                  )}
                  {!isNumeric && raw !== "" && raw}
                  {!isNumeric && raw === "" && "—"}
                </p>
                {isNumeric && col.maxPoints && raw !== "" && (
                  <ScoreBar value={num} max={col.maxPoints} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Totals summary — show if any formula column exists */}
      {row && columns.some((c) => c.type === "formula") && (
        <div className="border-t border-gray-100 pt-3 flex flex-wrap gap-3">
          {columns
            .filter((c) => c.type === "formula")
            .map((col) => {
              const raw = row.computedCells[col.id] ?? "";
              const num = parseFloat(raw);
              let displayValue = raw === "" ? "—" : raw;
              if (!isNaN(num) && raw !== "") {
                displayValue = Number.isInteger(num) ? num.toString() : num.toFixed(2);
              }
              return (
                <div key={col.id} className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">{col.name}:</span>
                  <span className="text-sm font-bold text-primary-700">
                    {displayValue}
                    {col.maxPoints && !isNaN(num) && (
                      <span className="text-xs font-normal text-gray-400 ml-0.5">/ {col.maxPoints}</span>
                    )}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

// ─── Subject accordion ────────────────────────────────────────────────────────

function SubjectSection({ item }: { item: StudentSubjectWithSheets }) {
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
        <Icon.ChevronDown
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GradesPage() {
  const { data: subjectGroups = [], isLoading } = useStudentScoreSubjects();

  // Total score entries across all sheets for summary badge
  const totalSheets = useMemo(
    () => subjectGroups.reduce((sum, g) => sum + g.sheets.length, 0),
    [subjectGroups],
  );

  return (
    <Layout>
      <div className="space-y-6" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Icon.Table size={18} className="text-primary-600 mt-1" />}
          title="Moji poeni"
          subtitle={
            isLoading
              ? ""
              : totalSheets > 0
              ? `${subjectGroups.length} ${subjectGroups.length === 1 ? "predmet" : "predmeta"} · ${totalSheets} ${totalSheets === 1 ? "tabela" : "tabele"}`
              : "Nema tabela poena"
          }
        />

        {/* Loading skeletons */}
        {isLoading && (
          <div className="space-y-6">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-12 rounded" />
                  <Skeleton className="h-4 w-40" />
                </div>
                <div className="card space-y-3">
                  <Skeleton className="h-4 w-36" />
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[0, 1, 2].map((j) => (
                      <div key={j} className="bg-gray-50 rounded-xl p-3 space-y-2">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-6 w-12" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && subjectGroups.length === 0 && (
          <EmptyState message="Asistenti još nisu kreirali tabele poena za vaše predmete." />
        )}

        {/* Subject sections */}
        {!isLoading && subjectGroups.length > 0 && (
          <div className="space-y-8">
            {subjectGroups.map((item) => (
              <SubjectSection key={item.subject.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

import type { UnifiedChange } from "../../../../types/DiffChangeTypes";
import { ValuePill } from "./DiffBadge";

interface VersionDiffListViewProps {
  changes: UnifiedChange[];
  noChangesLabel: string;
  identicalContentLabel: string;
  rowAddedLabel: string;
  rowRemovedLabel: string;
  colAddedLabel: (name: string) => string;
  colRemovedLabel: (name: string) => string;
}

function getInitials(studentName: string) {
  return studentName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

export function VersionDiffListView({
  changes,
  noChangesLabel,
  identicalContentLabel,
  rowAddedLabel,
  rowRemovedLabel,
  colAddedLabel,
  colRemovedLabel,
}: VersionDiffListViewProps) {
  if (changes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-good/30 bg-good/15 text-xl text-good">
          ✓
        </div>
        <p className="text-sm font-semibold text-good">{noChangesLabel}</p>
        <p className="text-xs text-txt-4">{identicalContentLabel}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {changes.map((change, index) => {
        if (change.type === "cell") {
          return (
            <div
              key={`cell-${index}`}
              className="flex flex-col gap-2 border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2 py-2 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center bg-(--tapiz-selected-soft) text-[0.5625rem] font-bold text-primary-400">
                  {getInitials(change.studentName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-2xs font-semibold text-txt-1">
                    {change.studentName}
                    {change.indexNumber && (
                      <span className="ml-1 text-[0.5625rem] font-normal text-txt-4">{change.indexNumber}</span>
                    )}
                  </p>
                  <p className="truncate text-3xs text-txt-3">{change.columnName}</p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <ValuePill value={change.oldValue} variant="old" />
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" className="text-txt-4">
                  <path
                    d="M3 7h8M8 4l3 3-3 3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <ValuePill value={change.newValue} variant="new" />
              </div>
            </div>
          );
        }

        if (change.type === "row") {
          const isAdded = change.kind === "added";
          return (
            <div
              key={`row-${index}`}
              className={`flex items-center gap-2 border px-2 py-1.5 ${
                isAdded ? "border-good/25 bg-good/8" : "border-warn/25 bg-warn/8"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center text-xs font-bold ${
                  isAdded ? "bg-good/20 text-good" : "bg-warn/20 text-warn"
                }`}
              >
                {isAdded ? "+" : "-"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-txt-1">
                  {change.studentName}
                  {change.indexNumber && (
                    <span className="ml-1 text-3xs font-normal text-txt-4">{change.indexNumber}</span>
                  )}
                </p>
              </div>
              <span
                className={`shrink-0 whitespace-nowrap px-1.5 py-0.5 text-[0.5625rem] font-semibold ${
                  isAdded ? "bg-good/20 text-good" : "bg-warn/20 text-warn"
                }`}
              >
                {isAdded ? rowAddedLabel : rowRemovedLabel}
              </span>
            </div>
          );
        }

        return (
          <div key={`col-${index}`} className="flex flex-wrap items-center gap-1.5 rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2 py-1.5 text-2xs">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-(--tapiz-bg-surface-muted) text-3xs font-bold text-txt-2">
              {change.kind === "added" ? "+" : change.kind === "removed" ? "-" : "↔"}
            </span>
            <span className="break-all text-txt-2">
              {change.kind === "renamed" ? (
                <>
                  <span className="text-warn line-through">{change.oldName}</span>
                  <span className="mx-1 text-txt-4">→</span>
                  <span className="font-semibold text-good">{change.newName}</span>
                </>
              ) : change.kind === "added" ? (
                colAddedLabel(change.name)
              ) : (
                colRemovedLabel(change.name)
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

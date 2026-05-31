import { Fragment } from "react";
import { Eye, Trash } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import type { FMChair } from "./types";

interface FMChairsTableProps {
  chairs: FMChair[];
  selectedDepartmentId: number | null;
  selectedChairId: number | null;
  noDepartmentSelectedLabel: string;
  emptyLabel: string;
  nameColumnLabel: string;
  shortNameColumnLabel: string;
  actionsColumnLabel: string;
  viewLabel: string;
  deleteLabel: string;
  onSelectChair: (chairId: number) => void;
  onDeleteChair: (chair: FMChair) => void;
}

export function FMChairsTable({
  chairs,
  selectedDepartmentId,
  selectedChairId,
  noDepartmentSelectedLabel,
  emptyLabel,
  nameColumnLabel,
  shortNameColumnLabel,
  actionsColumnLabel,
  viewLabel,
  deleteLabel,
  onSelectChair,
  onDeleteChair,
}: FMChairsTableProps) {
  return (
    <div className="border border-border">
      <table className="w-full table-collapse text-sm">
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-border bg-ink-300">
            {[nameColumnLabel, shortNameColumnLabel, actionsColumnLabel].map((header) => (
              <th
                key={header}
                className="px-4 py-2.5 text-left font-mono text-[9px] font-semibold tracking-[.12em] text-txt-4"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {!selectedDepartmentId ? (
            <tr>
              <td colSpan={3} className="px-4 py-8 text-center font-mono text-sm text-txt-4">
                {noDepartmentSelectedLabel}
              </td>
            </tr>
          ) : chairs.length === 0 ? (
            <tr>
              <td colSpan={3} className="px-4 py-8 text-center font-mono text-sm text-txt-4">
                {emptyLabel}
              </td>
            </tr>
          ) : (
            chairs.map((chair) => (
              <Fragment key={chair.id}>
                <tr
                  onClick={() => onSelectChair(chair.id)}
                  className={`hidden cursor-pointer border-t border-border transition-colors md:table-row ${
                    selectedChairId === chair.id
                      ? "border-l-2 border-l-signal-400 bg-signal-400/10"
                      : "hover:bg-ink-300/50"
                  }`}
                >
                  <td className="px-4 py-3 text-[13px] font-semibold text-txt-1">{chair.name}</td>
                  <td className="px-4 py-3 font-mono text-[10px] uppercase tracking-wide text-txt-4">
                    {chair.shortName ?? "—"}
                  </td>
                  <td className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline-secondary"
                        size="xs"
                        icon={<Eye size={12} />}
                        onClick={() => onSelectChair(chair.id)}
                      >
                        {viewLabel}
                      </Button>
                      <Button
                        variant="outline-danger"
                        size="xs"
                        icon={<Trash size={12} />}
                        onClick={() => onDeleteChair(chair)}
                      >
                        {deleteLabel}
                      </Button>
                    </div>
                  </td>
                </tr>

                <tr
                  onClick={() => onSelectChair(chair.id)}
                  className={`cursor-pointer border-t border-border transition-colors md:hidden ${
                    selectedChairId === chair.id ? "border-l-2 border-l-signal-400 bg-signal-400/10" : ""
                  }`}
                >
                  <td colSpan={3} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-semibold text-txt-1">{chair.name}</p>
                        {chair.shortName && (
                          <p className="font-mono text-[10px] uppercase tracking-wide text-txt-4">
                            {chair.shortName}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-1.5" onClick={(event) => event.stopPropagation()}>
                        <Button
                          variant="outline-secondary"
                          size="xs"
                          icon={<Eye size={12} />}
                          onClick={() => onSelectChair(chair.id)}
                        >
                          {viewLabel}
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="xs"
                          icon={<Trash size={12} />}
                          onClick={() => onDeleteChair(chair)}
                        >
                          {deleteLabel}
                        </Button>
                      </div>
                    </div>
                  </td>
                </tr>
              </Fragment>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

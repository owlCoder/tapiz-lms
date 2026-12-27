import { StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { DirectoryPerson } from "./directory.types";

interface DirectoryTableProps {
  columns: string[];
  people: DirectoryPerson[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

/** Narrow screens keep the name; the columns come back as there is room for them. */
const COLUMN = ["hidden md:table-cell", "hidden xl:table-cell", "hidden 2xl:table-cell"];

export function DirectoryTable({ columns, people, selectedId, onSelect }: DirectoryTableProps) {
  const { t } = useNamespace("admin");

  return (
    <table className="w-full table-fixed border-separate border-spacing-0 text-left">
      <thead>
        <tr className="text-xs font-semibold text-txt-3">
          <th className="sticky top-0 z-10 border-b border-(--tapiz-card-border) bg-(--tapiz-card-bg) px-4 py-2 font-semibold md:w-2/5">{t("directory.name")}</th>
          {columns.map((column, index) => (
            <th key={column} className={`sticky top-0 z-10 border-b border-(--tapiz-card-border) bg-(--tapiz-card-bg) px-3 py-2 font-semibold ${COLUMN[index] ?? "hidden"}`}>{column}</th>
          ))}
          <th className="sticky top-0 z-10 w-28 border-b border-(--tapiz-card-border) bg-(--tapiz-card-bg) px-3 py-2 font-semibold">{t("directory.status")}</th>
        </tr>
      </thead>
      <tbody>
        {people.map((person) => (
          <tr key={person.id} onClick={() => onSelect(person.id)} className={`cursor-pointer ${person.id === selectedId ? "bg-(--tapiz-selected-soft)" : "hover:bg-(--tapiz-hover)"}`}>
            <td className="border-b border-(--tapiz-card-border) px-4 py-2">
              {/* The row takes a click anywhere; this button is what the keyboard reaches. */}
              <button type="button" aria-pressed={person.id === selectedId} className="flex w-full min-w-0 cursor-pointer items-center gap-3 text-left">
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--tapiz-bg-surface-muted) text-2xs font-bold text-txt-2 uppercase">
                  {person.firstName.charAt(0)}{person.lastName.charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-txt-1">{person.firstName} {person.lastName}</span>
                  <span className="block truncate text-xs text-txt-3">{person.email}</span>
                </span>
              </button>
            </td>
            {person.cells.map((cell, index) => (
              <td key={columns[index]} title={cell} className={`truncate border-b border-(--tapiz-card-border) px-3 py-2 text-sm text-txt-2 ${COLUMN[index] ?? "hidden"}`}>{cell || "-"}</td>
            ))}
            <td className="border-b border-(--tapiz-card-border) px-3 py-2">
              <StatusBadge variant={person.active ? "active" : "inactive"} label={t(person.active ? "shared.status.active" : "shared.status.inactive")} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

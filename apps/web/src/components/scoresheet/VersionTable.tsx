// Desktop table showing saved sheet versions.
import { RotateCcw, Trash } from "../icons";
import { Button } from "../ui/forms/Button";
import type { SheetVersionSummary } from "../../models/sheet/SheetVersion";

interface Props {
  versions: SheetVersionSummary[];
  restoring: number | null;
  deleting: number | null;
  onRestore: (v: SheetVersionSummary) => void;
  onDelete: (v: SheetVersionSummary) => void;
  formatDate: (iso: string) => string;
}

export function VersionTable({ versions, restoring, deleting, onRestore, onDelete, formatDate }: Props) {
  return (
    <div className="hidden md:block overflow-x-auto -mx-1">
      <table className="w-full text-sm" style={{ minWidth: "100%" }}>
        <thead className="bg-gray-50 border-b border-gray-100">
          <tr>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Naziv</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Kreirano</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Akcije</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-primary-50">
          {versions.map((v, idx) => (
            <tr key={v.id} className={`${idx % 2 === 0 ? "bg-white" : "bg-gray-50"} transition-all hover:bg-none!`}>
              <td className="px-4 py-3 font-medium text-gray-800 wrap-break-word">{v.label}</td>
              <td className="px-4 py-3 text-primary-600 text-xs whitespace-nowrap">{formatDate(v.createdAt)}</td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <div className="flex items-center justify-end gap-2">
                  <Button variant="outline-secondary" onClick={() => onRestore(v)} disabled={restoring === v.id}
                    className="gap-1! text-xs! px-2.5! py-1.5! border-0!" title="Vrati">
                    {restoring === v.id
                      ? <span className="w-3 h-3 rounded-full border-2 border-primary-700 border-t-transparent animate-spin" />
                      : <RotateCcw size={13} />}
                    <span className="hidden sm:inline">Vrati</span>
                  </Button>
                  <Button variant="outline-danger" onClick={() => onDelete(v)} disabled={deleting === v.id}
                    className="gap-1! text-xs! px-2.5! py-1.5! border-0!" title="Brisanje">
                    {deleting === v.id
                      ? <span className="w-3 h-3 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
                      : <Trash size={13} />}
                    <span className="hidden sm:inline">Brisanje</span>
                  </Button>
                </div>
              </td>
            </tr>
          ))}
          {versions.length === 0 && (
            <tr><td colSpan={3} className="text-center text-gray-400 text-sm py-8">Nema verzija na ovoj stranici</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

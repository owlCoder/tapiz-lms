// Mobile card list showing saved sheet versions.
import { RotateCcw, Trash } from "../icons";
import type { SheetVersionSummary } from "../../models/sheet/SheetVersion";

interface Props {
  versions: SheetVersionSummary[];
  restoring: number | null;
  deleting: number | null;
  onRestore: (v: SheetVersionSummary) => void;
  onDelete: (v: SheetVersionSummary) => void;
  formatDate: (iso: string) => string;
}

export function VersionMobileCards({ versions, restoring, deleting, onRestore, onDelete, formatDate }: Props) {
  if (versions.length === 0) {
    return <div className="block md:hidden text-center text-gray-400 text-sm py-8">Nema verzija na ovoj stranici</div>;
  }

  return (
    <div className="block md:hidden space-y-3">
      {versions.map((v, idx) => (
        <div key={v.id} className={`p-4 rounded-xl border border-gray-100 transition-all ${idx % 2 === 0 ? "bg-white" : "bg-gray-50"}`}>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <p className="font-medium text-gray-800 text-sm">{v.label}</p>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => onRestore(v)}
                  className="p-2 rounded-lg bg-primary-50 hover:bg-primary-100 text-white hover:text-primary-600" title="Vrati">
                  {restoring === v.id
                    ? <span className="w-3.5 h-3.5 rounded-full border-2 border-primary-700 border-t-transparent animate-spin" />
                    : <RotateCcw size={14} />}
                </button>
                <button onClick={() => onDelete(v)}
                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-white hover:text-red-600" title="Obriši">
                  {deleting === v.id
                    ? <span className="w-3.5 h-3.5 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
                    : <Trash size={14} />}
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-400">{formatDate(v.createdAt)}</p>
            {v.createdByName && <p className="text-xs text-gray-400">{v.createdByName}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

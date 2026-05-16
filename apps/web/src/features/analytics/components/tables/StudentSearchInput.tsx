// Search box scoped to the student stats table.
import { Search } from "../../../../shared/components/icons";

export function StudentSearchInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <>
      <div className={`relative w-full`}>
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
          <Search size={15} />
        </span>
        <input
          className="input-field text-sm pl-9"
          placeholder="Pretraga po imenu / indeksu..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </>
  );
}

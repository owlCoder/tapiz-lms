export function StudentSearchInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      className="input-field text-sm sm:w-52"
      placeholder="Pretraga po imenu / indeksu..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
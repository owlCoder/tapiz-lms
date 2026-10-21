import { Select } from "@tapizlabs/ui";
import { useStudyProgramOptions } from "../hooks/useStudyProgramOptions";

interface StudyProgramSelectProps {
  id?: string;
  value: string;
  onChange: (smer: string) => void;
  placeholder: string;
}

/**
 * Picks a student's study programme (smer) from the faculty's list instead of free text, so a
 * typo cannot create a code nobody else uses. A value outside the list (a retired code) stays
 * selectable as itself; with no programmes defined yet it falls back to a text field.
 */
export function StudyProgramSelect({ id, value, onChange, placeholder }: StudyProgramSelectProps) {
  const { data: programs = [], isLoading } = useStudyProgramOptions();
  const active = programs.filter((p) => p.isActive);

  if (!isLoading && active.length === 0) {
    return (
      <input
        id={id}
        className="input-field w-full uppercase"
        type="text"
        maxLength={10}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value.toUpperCase())}
      />
    );
  }

  const known = active.some((p) => p.shortName === value);
  return (
    <Select id={id} value={value} onChange={(event) => onChange(event.target.value)} disabled={isLoading}>
      {!value && <option value="">{placeholder}</option>}
      {!known && value && <option value={value}>{value}</option>}
      {active.map((p) => (
        <option key={p.id} value={p.shortName}>{p.shortName} · {p.name}</option>
      ))}
    </Select>
  );
}

import { useNamespace } from "../../../i18n/useNamespace";
import { adminLabelClass } from "./adminFormStyles";
import { Select } from "@tapizlabs/ui";

interface FilterBarProps {
  universities: { id: number; name: string; shortName: string }[];
  faculties: { id: number; name: string; shortName: string }[];
  universityId: number | null;
  facultyId: number | null;
  onUniversity: (id: number | null) => void;
  onFaculty: (id: number | null) => void;
  smer?: string;
  onSmer?: (v: string) => void;
}

export function FilterBar({
  universities,
  faculties,
  universityId,
  facultyId,
  onUniversity,
  onFaculty,
  smer,
  onSmer,
}: FilterBarProps) {
  const { t } = useNamespace("admin");

  return (
    <div className="rounded-lg flex flex-wrap items-center gap-3 px-4 py-3 bg-ink-200 border border-border">
      <label className={`${adminLabelClass} mb-0`}>{t("shared.filters.label")}</label>
      <Select
        value={universityId ?? ""}
        onChange={(e) => {
          onUniversity(e.target.value ? Number(e.target.value) : null);
          onFaculty(null);
          onSmer?.("");
        }}
        className="rounded-sm px-3 py-1.5 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300 min-w-45"
      >
        <option value="">{t("shared.filters.allUniversities")}</option>
        {universities.map((u) => (
          <option key={u.id} value={u.id}>{u.shortName} - {u.name}</option>
        ))}
      </Select>
      <Select
        value={facultyId ?? ""}
        onChange={(e) => {
          onFaculty(e.target.value ? Number(e.target.value) : null);
          onSmer?.("");
        }}
        disabled={!universityId}
        className="rounded-sm px-3 py-1.5 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300 disabled:opacity-40 min-w-45"
      >
        <option value="">{t("shared.filters.allFaculties")}</option>
        {faculties.map((f) => (
          <option key={f.id} value={f.id}>{f.shortName} - {f.name}</option>
        ))}
      </Select>
      {onSmer !== undefined && (
        <input
          type="text"
          placeholder={t("shared.filters.majorPlaceholder")}
          value={smer ?? ""}
          onChange={(e) => onSmer(e.target.value)}
          className="font-semibold rounded-sm px-3 py-1.5 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300 min-w-35"
        />
      )}
    </div>
  );
}


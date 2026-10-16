import { useNamespace } from "../../../i18n/useNamespace";
import { adminLabelClass } from "./adminFormStyles";
import { Input, Select } from "@tapizlabs/ui";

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
    <div className="tapiz-card px-4 py-3.5">
      <span className={adminLabelClass}>{t("shared.filters.label")}</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Select
          value={universityId ?? ""}
          onChange={(e) => {
            onUniversity(e.target.value ? Number(e.target.value) : null);
            onFaculty(null);
            onSmer?.("");
          }}
          aria-label={t("shared.filters.allUniversities")}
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
          aria-label={t("shared.filters.allFaculties")}
        >
          <option value="">{t("shared.filters.allFaculties")}</option>
          {faculties.map((f) => (
            <option key={f.id} value={f.id}>{f.shortName} - {f.name}</option>
          ))}
        </Select>
        {onSmer !== undefined && (
          <Input
            type="text"
            placeholder={t("shared.filters.majorPlaceholder")}
            value={smer ?? ""}
            onChange={(e) => onSmer(e.target.value)}
            aria-label={t("shared.filters.majorPlaceholder")}
          />
        )}
      </div>
    </div>
  );
}


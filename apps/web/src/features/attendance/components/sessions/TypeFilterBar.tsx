import { useTranslation } from "react-i18next";
import { Clock, UserCheck } from "@tapizlabs/ui";
import { SessionType, ALL_SESSION_TYPES } from "../../../../constants/SessionTypes";
import { FilterChip } from "../../../../shared/components/ui/FilterChip";

interface TypeFilterProps {
  active: SessionType | null;
  available: Set<SessionType>;
  onChange: (t: SessionType | null) => void;
}

/** Narrows what is shown to one kind of session; absent while a subject has only one kind. */
export function TypeFilterBar({ active, available, onChange }: TypeFilterProps) {
  const { t } = useTranslation("attendance");
  if (available.size < 2) return null;

  return (
    <div className="flex flex-wrap gap-2">
      <FilterChip icon={<UserCheck size={13} />} label={t("sessionTypes.all", { defaultValue: "Svi" })} active={active === null} onClick={() => onChange(null)} />
      {ALL_SESSION_TYPES.filter((type) => available.has(type)).map((type) => (
        <FilterChip key={type} icon={<Clock size={13} />} label={t(`sessionTypes.${type}`, { defaultValue: type })} active={active === type} onClick={() => onChange(type)} />
      ))}
    </div>
  );
}

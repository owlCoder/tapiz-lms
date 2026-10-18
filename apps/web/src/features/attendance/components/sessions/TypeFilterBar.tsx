import { useTranslation } from "react-i18next";
import { Clock, Select, UserCheck } from "@tapizlabs/ui";
import { SessionType, ALL_SESSION_TYPES } from "../../../../constants/SessionTypes";
import { SegmentedTabs } from "../../../../shared/components/ui/segmentedTabs";

const TYPE_ICON_CLS: Record<SessionType, string> = {
  "Predavanja":           "text-txt-3",
  "Računarske vežbe":     "text-primary-300",
  "Auditorne vežbe":      "text-signal-400",
  "Laboratorijske vežbe": "text-cat-violet",
  "Konsultacije":         "text-txt-1",
};

interface TypeFilterProps {
  active: SessionType | null;
  available: Set<SessionType>;
  onChange: (t: SessionType | null) => void;
}

export function TypeFilterBar({ active, available, onChange }: TypeFilterProps) {
  const { t } = useTranslation("attendance");
  if (available.size < 2) return null;

  const allLabel = t("sessionTypes.all", { defaultValue: "Svi" });
  const availableList = ALL_SESSION_TYPES.filter((type) => available.has(type));

  return (
    <>
      {/* Mobile: native select. Visibility lives on wrappers: the DS roots set their own
          display, which would override a `hidden` passed through className. */}
      <div className="w-full md:hidden">
      <Select
        className="w-full"
        value={active ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : e.target.value as SessionType)}
      >
        <option value="">{allLabel}</option>
        {availableList.map((type) => (
          <option key={type} value={type}>
            {t(`sessionTypes.${type}`, { defaultValue: type })}
          </option>
        ))}
      </Select>
      </div>

      {/* Desktop: pill tabs */}
      <div className="hidden md:block">
      <SegmentedTabs
        activeId={active ?? ""}
        onChange={(next) => onChange(next === "" ? null : (next as SessionType))}
        items={[
          { id: "", label: allLabel, icon: <UserCheck size={14} /> },
          ...availableList.map((type) => ({
            id: type,
            label: t(`sessionTypes.${type}`, { defaultValue: type }),
            icon: <Clock size={14} className={TYPE_ICON_CLS[type]} />,
          })),
        ]}
      />
      </div>
    </>
  );
}



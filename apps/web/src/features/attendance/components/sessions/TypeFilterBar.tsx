import { useTranslation } from "react-i18next";
import { UserCheck, Clock } from "@tapizlabs/ui";
import { SessionType, ALL_SESSION_TYPES } from "../../../../constants/SessionTypes";

const TYPE_ICON_CLS: Record<SessionType, string> = {
  "Predavanja":           "text-txt-3",
  "Računarske vežbe":     "text-primary-300",
  "Auditorne vežbe":      "text-[var(--color-signal-400)]",
  "Laboratorijske vežbe": "text-warn",
  "Konsultacije":         "text-good",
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
      {/* Mobile: native select */}
      <select
        className="md:hidden w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300"
        value={active ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : e.target.value as SessionType)}
      >
        <option value="">{allLabel}</option>
        {availableList.map((type) => (
          <option key={type} value={type}>
            {t(`sessionTypes.${type}`, { defaultValue: type })}
          </option>
        ))}
      </select>

      {/* Desktop: pill tabs */}
      <div className="hidden md:flex w-fit gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
        <button
          onClick={() => onChange(null)}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
            active === null
              ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100"
              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <UserCheck size={14} />
          {allLabel}
        </button>
        {availableList.map((type) => {
          const isActive = active === type;
          return (
            <button
              key={type}
              onClick={() => onChange(isActive ? null : type)}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
                isActive
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              <Clock size={14} className={isActive ? "text-gray-900 dark:text-gray-100" : TYPE_ICON_CLS[type]} />
              {t(`sessionTypes.${type}`, { defaultValue: type })}
            </button>
          );
        })}
      </div>
    </>
  );
}

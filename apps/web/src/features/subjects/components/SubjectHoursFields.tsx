import { Stepper } from "../../../shared/components/ui/Stepper";
import { useNamespace } from "../../../i18n/useNamespace";
import { withAmount } from "../models/withAmount";
import { SettingRow } from "../../../shared/components/ui/SettingRow";
import type { SubjectFormProps } from "./SubjectForm.types";

/** Teaching-load types of the rulebook: lectures, auditory and computer exercises. */
const WEEKLY_HOURS_TYPES = ["lecture", "exercise_auditory", "exercise_computer"] as const;

/** Hours of teaching in a week, by kind. */
export function SubjectHoursFields({ weeklyHours, onWeeklyHoursChange }: SubjectFormProps) {
  const { t } = useNamespace("subjects");
  const total = WEEKLY_HOURS_TYPES.reduce((sum, type) => sum + (weeklyHours[type] ?? 0), 0);

  return (
    <div>
      {WEEKLY_HOURS_TYPES.map((type) => (
        <SettingRow key={type} label={t(`form.weeklyHoursType.${type}`)}>
          <Stepper
            label={t(`form.weeklyHoursType.${type}`)}
            decreaseLabel={t("form.less")}
            increaseLabel={t("form.more")}
            value={weeklyHours[type] ?? 0}
            max={20}
            onChange={(value) => onWeeklyHoursChange(withAmount(weeklyHours, type, value))}
          />
        </SettingRow>
      ))}
      <p className="mt-2 flex items-center justify-between rounded-xl bg-ink-300 px-3 py-2.5 text-sm font-semibold text-txt-1">
        {t("form.weeklyTotal")}
        <span className="font-mono">{total}</span>
      </p>
    </div>
  );
}

import { ALL_SESSION_TYPES } from "../../../constants/SessionTypes";
import { Stepper } from "../../../shared/components/ui/Stepper";
import { useNamespace } from "../../../i18n/useNamespace";
import { withAmount } from "../models/withAmount";
import { OptionalAmount } from "./OptionalAmount";
import { SettingRow } from "../../../shared/components/ui/SettingRow";
import type { SubjectFormProps } from "./SubjectForm.types";

/** How much may be missed, what the exam requires and how often the QR code changes. */
export function SubjectAttendanceFields(props: SubjectFormProps) {
  const { t } = useNamespace("subjects");
  const stepLabels = { decreaseLabel: t("form.less"), increaseLabel: t("form.more") };

  return (
    <div>
      <SettingRow label={t("form.absenceThresholdLabel")} hint={t("form.zeroUnlimited")}>
        <Stepper {...stepLabels} label={t("form.absenceThresholdLabel")} value={props.absenceThreshold} max={999} onChange={props.onThresholdChange} />
      </SettingRow>
      <SettingRow label={t("form.minAttendancePctLabel")} hint={t("form.minAttendancePctHint")}>
        <OptionalAmount label={t("form.minAttendancePctLabel")} value={props.minAttendancePct} min={0} max={100} unit="%" placeholder="75" onChange={props.onMinAttendancePctChange} />
      </SettingRow>
      <SettingRow label={t("form.qrRotateIntervalLabel")} hint={t("form.qrRotateIntervalHint")}>
        <OptionalAmount label={t("form.qrRotateIntervalLabel")} value={props.qrRotateIntervalSec} min={10} max={300} step={5} unit="s" placeholder="30" onChange={props.onQrRotateIntervalSecChange} />
      </SettingRow>

      <h4 className="mt-4 text-sm font-semibold text-txt-1">{t("form.sessionTypeLimitsLabel")}</h4>
      <p className="text-xs text-txt-3">{t("form.zeroUnlimited")}</p>
      <ul className="mt-2 rounded-xl bg-ink-300 px-3 py-1">
        {ALL_SESSION_TYPES.map((type) => (
          <li key={type} className="flex items-center justify-between gap-3 border-t border-border py-1.5 first:border-t-0">
            <span className="text-sm text-txt-1">{type}</span>
            <Stepper {...stepLabels} label={type} value={props.sessionTypeLimits[type] ?? 0} max={99} onChange={(value) => props.onLimitsChange(withAmount(props.sessionTypeLimits, type, value))} />
          </li>
        ))}
      </ul>
    </div>
  );
}

import { Clock, FormError, Select } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { IDLE_LOCK_DISABLED_MINUTES, IDLE_LOCK_PRESETS_MINUTES, useAuth, useSessionLockSetting, useUpdateSessionLockSetting } from "../../../auth";

/** Assistant's inactivity lock: how long the app may stay idle before it asks for the password. */
export function SessionLockRow() {
  const { t } = useNamespace("settings");
  const { user } = useAuth();
  const { data, isLoading } = useSessionLockSetting(user?.sub, true);
  const mutation = useUpdateSessionLockSetting(user?.sub);

  const current = data?.idleLockMinutes;
  const presets = IDLE_LOCK_PRESETS_MINUTES.filter((minutes) =>
    !data || (minutes >= data.minMinutes && minutes <= data.maxMinutes));
  // A value set outside the presets (still within the API bounds) stays selectable as itself.
  const options = current !== undefined && current !== IDLE_LOCK_DISABLED_MINUTES && !presets.some((minutes) => minutes === current)
    ? [...presets, current].sort((a, b) => a - b)
    : [...presets];
  const label = (minutes: number) => minutes % 60 === 0
    ? t("security.sessionLock.hours", { count: minutes / 60 })
    : t("security.sessionLock.minutes", { count: minutes });

  return (
    <div className="grid min-h-[5.25rem] grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-3 border-b border-border/70 px-4 py-4 last:border-b-0 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:items-center">
      <span className="tapiz-icon-tile grid size-10 shrink-0 place-items-center rounded-xl">
        <Clock size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <label htmlFor="session-lock-minutes" className="text-sm font-semibold text-txt-1">{t("security.sessionLock.title")}</label>
        <div className="mt-1 text-xs-plus leading-relaxed text-txt-2">{t("security.sessionLock.desc")}</div>
        {mutation.isError ? <FormError message={t("security.sessionLock.saveError")} /> : null}
      </div>
      <Select
        id="session-lock-minutes"
        className="col-start-2 w-full sm:col-start-3 sm:w-44"
        value={current ?? ""}
        disabled={isLoading || current === undefined || mutation.isPending}
        onChange={(event) => mutation.mutate(Number(event.target.value))}
      >
        {current === undefined ? <option value="">{t("security.sessionLock.loading")}</option> : null}
        <option value={IDLE_LOCK_DISABLED_MINUTES}>{t("security.sessionLock.off")}</option>
        {options.map((minutes) => <option key={minutes} value={minutes}>{label(minutes)}</option>)}
      </Select>
    </div>
  );
}

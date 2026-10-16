import { Activity, Contrast, Link2, Select, Switch, Type } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import {
  useAccessibility,
  type A11yFontScale,
} from "../../../shared/hooks/useAccessibility";
import { SettingsPageSection } from "./shared/SettingsPageSection";

const FONT_OPTIONS: A11yFontScale[] = ["sm", "md", "lg", "xl"];

function PreferenceRow({
  icon,
  label,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex min-h-20 items-start gap-3 px-4 py-4 sm:items-center">
      <span className="tapiz-icon-tile grid size-9 shrink-0 place-items-center rounded-lg">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <Switch
          label={<span className="text-sm font-semibold text-txt-1">{label}</span>}
          description={<span className="text-xs-plus leading-relaxed text-txt-2">{description}</span>}
          checked={checked}
          onChange={onChange}
        />
      </div>
    </div>
  );
}

export function AccessibilitySection() {
  const { t } = useNamespace("settings");
  const {
    fontScale,
    reduceMotion,
    underlineLinks,
    highContrast,
    setFontScale,
    setReduceMotion,
    setUnderlineLinks,
    setHighContrast,
  } = useAccessibility();

  return (
    <div>
      <SettingsPageSection
        title={t("accessibility.readingTitle")}
        description={t("accessibility.fontDesc")}
      >
        <div className="settings-surface overflow-hidden rounded-2xl border border-border/55 bg-ink-000/42 shadow-sm">
          <div className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center">
            <span className="tapiz-icon-tile grid size-9 shrink-0 place-items-center rounded-lg">
              <Type size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <label htmlFor="settings-font-size" className="text-sm font-semibold text-txt-1">
                {t("accessibility.fontTitle")}
              </label>
              <p className="mt-1 text-xs-plus leading-relaxed text-txt-2">
                {t("accessibility.fontDesc")}
              </p>
            </div>
            <Select
              id="settings-font-size"
              value={fontScale}
              onChange={(event) => setFontScale(event.target.value as A11yFontScale)}
              className="h-11 w-full sm:w-52"
            >
              {FONT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {t(`accessibility.font.${option}`)}
                </option>
              ))}
            </Select>
          </div>
          <div className="divide-y divide-border/70 border-t border-border/70">
            <PreferenceRow
              icon={<Contrast size={17} />}
              label={t("accessibility.highContrast")}
              description={t("accessibility.highContrastDesc")}
              checked={highContrast}
              onChange={setHighContrast}
            />
            <PreferenceRow
              icon={<Activity size={17} />}
              label={t("accessibility.reduceMotion")}
              description={t("accessibility.reduceMotionDesc")}
              checked={reduceMotion}
              onChange={setReduceMotion}
            />
            <PreferenceRow
              icon={<Link2 size={17} />}
              label={t("accessibility.underlineLinks")}
              description={t("accessibility.underlineLinksDesc")}
              checked={underlineLinks}
              onChange={setUnderlineLinks}
            />
          </div>
        </div>
      </SettingsPageSection>
    </div>
  );
}

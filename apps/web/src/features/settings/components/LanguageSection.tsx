import { Globe, Select } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useLanguage, type Language } from "../../../shared/hooks/useLanguage";
import { SettingsPageSection } from "./shared/SettingsPageSection";

interface LanguageOption {
  value: Language;
  label: string;
  short: string;
}

export function LanguageSection() {
  const { t } = useNamespace("common");
  const { t: tSettings } = useNamespace("settings");
  const { language, setLanguage } = useLanguage();
  const options: LanguageOption[] = [
    { value: "sr", label: t("language.sr"), short: t("language.srShort") },
    { value: "sr-Cyrl", label: t("language.srCyrl"), short: t("language.srCyrlShort") },
    { value: "en", label: t("language.en"), short: t("language.enShort") },
    { value: "hu", label: t("language.hu"), short: t("language.huShort") },
    { value: "fr", label: t("language.fr"), short: t("language.frShort") },
  ];
  const selected = options.find((option) => option.value === language) ?? options[0];

  return (
    <div>
      <SettingsPageSection
        title={tSettings("language.displayTitle")}
        description={tSettings("page.descriptions.language")}
      >
        <div className="settings-surface rounded-2xl border border-border/55 bg-ink-000/42 p-4 shadow-sm sm:p-5">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] sm:items-center">
            <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-300/9 text-primary-300">
              <Globe size={18} />
            </span>
            <div className="min-w-0">
              <label htmlFor="settings-language" className="block text-sm font-semibold text-txt-1">
                {tSettings("language.selectLabel")}
              </label>
              <p className="mt-1 text-xs-plus leading-relaxed text-txt-2">
                {tSettings("language.current", { language: selected.label })}
              </p>
            </div>
            </div>
            <Select
              id="settings-language"
              value={language}
              onChange={(event) => setLanguage(event.target.value as Language)}
              className="h-11 w-full"
            >
              {options.map((option) => (
                <option key={option.value} value={option.value} data-meta={option.short}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </SettingsPageSection>
    </div>
  );
}

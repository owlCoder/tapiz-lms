// Settings section for choosing the app display language.
import { useNamespace } from "../../../i18n/useNamespace";
import { Check } from "@tapizlabs/ui";
import { useLanguage, type Language } from "../../../shared/hooks/useLanguage";
import { SettingsCard } from "./shared/SettingsCard";

interface LanguageOption {
  value: Language;
  label: string;
  short: string;
}

function LanguageTile({
  option,
  selected,
  onSelect,
}: {
  option: LanguageOption;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex min-h-16 items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
        selected
          ? "border-primary-300/40 bg-primary-300/10"
          : "border-border/55 bg-ink-100/48 hover:border-primary-300/28 hover:bg-ink-300/60"
      }`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-ink-300/65 text-[11px] font-bold text-txt-2">
        {option.short}
      </span>
      <span className="min-w-0 flex-1 font-display text-sm font-semibold text-txt-1">
        {option.label}
      </span>
      {selected && (
        <span className="shrink-0 text-primary-300">
          <Check size={16} />
        </span>
      )}
    </button>
  );
}

export function LanguageSection() {
  const { t } = useNamespace("common");
  const { language, setLanguage } = useLanguage();

  const OPTIONS: LanguageOption[] = [
    { value: "sr", label: t("language.sr"), short: t("language.srShort") },
    { value: "sr-Cyrl", label: t("language.srCyrl"), short: t("language.srCyrlShort") },
    { value: "en", label: t("language.en"), short: t("language.enShort") },
    { value: "hu", label: t("language.hu"), short: t("language.huShort") },
    { value: "fr", label: t("language.fr"), short: t("language.frShort") },
  ];

  return (
    <div className="space-y-4">
      <SettingsCard>
        <h3 className="mb-3 font-display text-[15px] font-bold text-txt-1">
          {t("language.label")}
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {OPTIONS.map((opt) => (
            <LanguageTile
              key={opt.value}
              option={opt}
              selected={language === opt.value}
              onSelect={() => setLanguage(opt.value)}
            />
          ))}
        </div>
      </SettingsCard>
    </div>
  );
}

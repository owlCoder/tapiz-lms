import { Button, Palette, Pin, SegmentedTabs, Select, Switch } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useAccessibility, type A11yFontScale } from "../../../../shared/hooks/useAccessibility";
import { useLanguage, type Language } from "../../../../shared/hooks/useLanguage";
import { usePinnedPages } from "../../../personalization";
import { SettingLine } from "../shared/SettingLine";
import { SettingsBlock } from "../shared/SettingsBlock";
import { ThemeTiles } from "./ThemeTiles";
import { AccentSwatches } from "../../../../shared/components/ui/AccentSwatches";

const LANGUAGES: { value: Language; key: string }[] = [
  { value: "sr", key: "sr" },
  { value: "sr-Cyrl", key: "srCyrl" },
  { value: "en", key: "en" },
  { value: "hu", key: "hu" },
  { value: "fr", key: "fr" },
];
const FONT_SIZES: { id: A11yFontScale; size: string }[] = [
  { id: "sm", size: "text-xs" },
  { id: "md", size: "text-sm" },
  { id: "lg", size: "text-base" },
  { id: "xl", size: "text-lg" },
];

/** Everything about how the program looks and reads, each changed where it is. */
export function DisplayBlock() {
  const { t } = useNamespace("settings");
  const { t: tCommon } = useNamespace("common");
  const { language, setLanguage } = useLanguage();
  const a11y = useAccessibility();
  const { pins, clear } = usePinnedPages();
  const switches = [
    { key: "highContrast", checked: a11y.highContrast, set: a11y.setHighContrast },
    { key: "reduceMotion", checked: a11y.reduceMotion, set: a11y.setReduceMotion },
    { key: "underlineLinks", checked: a11y.underlineLinks, set: a11y.setUnderlineLinks },
  ] as const;

  return (
    <SettingsBlock help="display" icon={<Palette size={16} />} title={t("overview.display")}>
      <ThemeTiles />
      <SettingLine label={tCommon("accent.label")}>
        <AccentSwatches />
      </SettingLine>
      <SettingLine label={t("language.selectLabel")}>
        <div className="w-44">
          <Select aria-label={t("language.selectLabel")} value={language} onChange={(event) => setLanguage(event.target.value as Language)}>
            {LANGUAGES.map(({ value, key }) => <option key={value} value={value}>{tCommon(`language.${key}`)}</option>)}
          </Select>
        </div>
      </SettingLine>
      <SettingLine label={t("accessibility.fontTitle")}>
        <SegmentedTabs
          size="xs"
          activeId={a11y.fontScale}
          onChange={(id) => a11y.setFontScale(id as A11yFontScale)}
          items={FONT_SIZES.map(({ id, size }) => ({ id, icon: <span aria-hidden="true" className={`font-bold ${size}`}>A</span>, label: <span className="sr-only">{t(`accessibility.font.${id}`)}</span> }))}
        />
      </SettingLine>
      <SettingLine label={t("overview.compact")} hint={t("appearance.densityDesc")}>
        <Switch label={<span className="sr-only">{t("overview.compact")}</span>} checked={a11y.density === "compact"} onChange={(checked) => a11y.setDensity(checked ? "compact" : "comfortable")} />
      </SettingLine>
      {switches.map(({ key, checked, set }) => (
        <SettingLine key={key} label={t(`accessibility.${key}`)}>
          <Switch label={<span className="sr-only">{t(`accessibility.${key}`)}</span>} checked={checked} onChange={set} />
        </SettingLine>
      ))}
      <SettingLine label={t("appearance.pinsTitle")} hint={t("appearance.pinsCount", { count: pins.length })}>
        <Button variant="secondary" size="sm" icon={<Pin size={14} />} disabled={pins.length === 0} onClick={clear}>{t("appearance.pinsClear")}</Button>
      </SettingLine>
    </SettingsBlock>
  );
}

// Settings section for accessibility: UI font scale, reduced motion, underlined links.
import { useNamespace } from "../../../i18n/useNamespace";
import { Check, Eye, TextIcon } from "@tapizlabs/ui";
import { useAccessibility, type A11yFontScale } from "../../../shared/hooks/useAccessibility";
import { SettingsCard } from "./shared/SettingsCard";

const FONT_OPTIONS: { id: A11yFontScale; sample: string }[] = [
  { id: "sm", sample: "A" },
  { id: "md", sample: "A" },
  { id: "lg", sample: "A" },
  { id: "xl", sample: "A" },
];

const SAMPLE_SIZE: Record<A11yFontScale, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
  xl: "text-lg",
};

function ToggleRow({
  label, desc, checked, onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-ink-300/40 p-3 transition-colors hover:border-primary-300/40">
      <span>
        <span className="block text-[13px] font-semibold text-txt-1">{label}</span>
        <span className="block text-xs text-txt-3">{desc}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-primary-300"
      />
    </label>
  );
}

export function AccessibilitySection() {
  const { t } = useNamespace("settings");
  const { fontScale, reduceMotion, underlineLinks, setFontScale, setReduceMotion, setUnderlineLinks } = useAccessibility();

  return (
    <div className="space-y-4">
      <SettingsCard>
        <div className="mb-3 flex items-center gap-2">
          <TextIcon size={15} className="text-primary-300" />
          <p className="text-[13px] font-semibold text-txt-1">{t("accessibility.fontTitle")}</p>
        </div>
        <p className="mb-3 text-xs text-txt-3">{t("accessibility.fontDesc")}</p>
        <div className="grid grid-cols-4 gap-2">
          {FONT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={fontScale === opt.id}
              onClick={() => setFontScale(opt.id)}
              className={`flex flex-col items-center gap-1 rounded-xl border p-3 transition-colors ${
                fontScale === opt.id
                  ? "border-primary-300/60 bg-primary-300/10 text-primary-300"
                  : "border-border bg-ink-300/40 text-txt-3 hover:border-primary-300/40 hover:bg-ink-300"
              }`}
            >
              <span className={`${SAMPLE_SIZE[opt.id]} font-bold`}>{opt.sample}</span>
              <span className="flex items-center gap-1 text-xs font-semibold">
                {t(`accessibility.font.${opt.id}`)}
                {fontScale === opt.id && <Check size={11} />}
              </span>
            </button>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard>
        <div className="mb-3 flex items-center gap-2">
          <Eye size={15} className="text-primary-300" />
          <p className="text-[13px] font-semibold text-txt-1">{t("accessibility.readingTitle")}</p>
        </div>
        <div className="space-y-2">
          <ToggleRow
            label={t("accessibility.reduceMotion")}
            desc={t("accessibility.reduceMotionDesc")}
            checked={reduceMotion}
            onChange={setReduceMotion}
          />
          <ToggleRow
            label={t("accessibility.underlineLinks")}
            desc={t("accessibility.underlineLinksDesc")}
            checked={underlineLinks}
            onChange={setUnderlineLinks}
          />
        </div>
      </SettingsCard>
    </div>
  );
}

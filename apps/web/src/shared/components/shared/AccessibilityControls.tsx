// Shared accessibility controls (font scale, reduce motion, underline links) — used by
// both the in-app Settings panel and the landing-page navbar popover.
import { useTranslation } from "react-i18next";
import { Check } from "@tapizlabs/ui";
import { useAccessibility, type A11yFontScale } from "../../hooks/useAccessibility";

const FONT_OPTIONS: A11yFontScale[] = ["sm", "md", "lg", "xl"];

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
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-ink-300/40 p-2.5 transition-colors hover:border-primary-300/40">
      <span>
        <span className="block text-xs font-semibold text-txt-1">{label}</span>
        <span className="block text-[11px] text-txt-3">{desc}</span>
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

export function AccessibilityControls() {
  const { t } = useTranslation("settings");
  const { fontScale, reduceMotion, underlineLinks, setFontScale, setReduceMotion, setUnderlineLinks } = useAccessibility();

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-[13px] font-semibold text-txt-1">{t("accessibility.fontTitle")}</p>
        <div className="grid grid-cols-4 gap-1.5">
          {FONT_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              aria-pressed={fontScale === opt}
              onClick={() => setFontScale(opt)}
              className={`flex flex-col items-center gap-1 rounded-lg border p-2 transition-colors ${
                fontScale === opt
                  ? "border-primary-300/60 bg-primary-300/10 text-primary-300"
                  : "border-border bg-ink-300/40 text-txt-3 hover:border-primary-300/40 hover:bg-ink-300"
              }`}
            >
              <span className={`${SAMPLE_SIZE[opt]} font-bold`}>A</span>
              <span className="flex items-center gap-0.5 text-[11px] font-semibold">
                {t(`accessibility.font.${opt}`)}
                {fontScale === opt && <Check size={10} />}
              </span>
            </button>
          ))}
        </div>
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
    </div>
  );
}

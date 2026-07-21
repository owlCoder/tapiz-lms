// Shared accessibility controls (font scale, reduce motion, underline links) - used by
// both the in-app Settings panel and the landing-page navbar popover.
import { useTranslation } from "react-i18next";
import { Check, Switch } from "@tapizlabs/ui";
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
    <div className="rounded-xl border border-border/55 bg-ink-100/48 p-3.5 transition-colors hover:border-primary-300/28">
      <Switch
        label={<span className="text-sm font-semibold text-txt-1">{label}</span>}
        description={<span className="text-xs text-txt-3">{desc}</span>}
        checked={checked}
        onChange={onChange}
      />
    </div>
  );
}

export function AccessibilityControls() {
  const { t } = useTranslation("settings");
  const { fontScale, reduceMotion, underlineLinks, setFontScale, setReduceMotion, setUnderlineLinks } = useAccessibility();

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-txt-1">{t("accessibility.fontTitle")}</p>
        <div className="grid grid-cols-4 gap-1.5">
          {FONT_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              aria-pressed={fontScale === opt}
              onClick={() => setFontScale(opt)}
              className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border p-2 transition-colors ${
                fontScale === opt
                  ? "border-primary-300/40 bg-primary-300/10 text-primary-300"
                  : "border-border/55 bg-ink-100/48 text-txt-3 hover:border-primary-300/28 hover:bg-ink-300/60"
              }`}
            >
              <span className={`${SAMPLE_SIZE[opt]} font-bold`}>A</span>
              <span className="text-[11px] font-semibold">{t(`accessibility.font.${opt}`)}</span>
              <Check size={10} className={fontScale === opt ? "" : "invisible"} />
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

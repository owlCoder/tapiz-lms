// Shared accessibility controls (font scale, reduce motion, underline links) - used by
// both the in-app Settings panel and the landing-page navbar popover.
import { useTranslation } from "react-i18next";
import { Activity, Check, Link2, Switch } from "@tapizlabs/ui";
import { useAccessibility, type A11yFontScale } from "../../hooks/useAccessibility";

const FONT_OPTIONS: A11yFontScale[] = ["sm", "md", "lg", "xl"];

const SAMPLE_SIZE: Record<A11yFontScale, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
  xl: "text-lg",
};

function ToggleRow({
  icon, label, desc, checked, onChange,
}: {
  icon: React.ReactNode;
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3 px-2 py-4 transition-colors hover:bg-ink-200/70">
      <span className="grid size-8 shrink-0 place-items-center text-primary-300">{icon}</span>
      <div className="min-w-0 flex-1"><Switch
        label={<span className="text-sm font-semibold text-txt-1">{label}</span>}
        description={<span className="text-xs text-txt-2">{desc}</span>}
        checked={checked}
        onChange={onChange}
      /></div>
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
              className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border p-2 transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/65 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-100 ${
                fontScale === opt
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
                  : "border-border-hi bg-transparent text-txt-2 hover:border-primary-300/55 hover:bg-ink-100"
              }`}
            >
              <span className={`${SAMPLE_SIZE[opt]} font-bold`}>A</span>
              <span className="text-2xs font-semibold">{t(`accessibility.font.${opt}`)}</span>
              <Check size={10} className={fontScale === opt ? "" : "invisible"} />
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-border border-y border-border">
        <ToggleRow
          icon={<Activity size={16} />}
          label={t("accessibility.reduceMotion")}
          desc={t("accessibility.reduceMotionDesc")}
          checked={reduceMotion}
          onChange={setReduceMotion}
        />
        <ToggleRow
          icon={<Link2 size={16} />}
          label={t("accessibility.underlineLinks")}
          desc={t("accessibility.underlineLinksDesc")}
          checked={underlineLinks}
          onChange={setUnderlineLinks}
        />
      </div>
    </div>
  );
}

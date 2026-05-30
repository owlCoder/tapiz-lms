import { useNamespace } from "../../../../../i18n/useNamespace";
import type { FooterBottomBarProps } from "./types";

export function FooterBottomBar({ onPrivacyClick, onTermsClick }: FooterBottomBarProps) {
  const { t } = useNamespace("landing");

  return (
    <div className="border-t border-border">
      <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <span className="text-[10px] font-mono tracking-widest text-txt-4">
          {t("common.copyright", { year: new Date().getFullYear() })}
        </span>
        <div className="flex items-center gap-5">
          <button onClick={onPrivacyClick} className="text-[11px] transition-colors text-txt-4 hover:text-primary-300" type="button">
            {t("footer.privacy")}
          </button>
          <button onClick={onTermsClick} className="text-[11px] transition-colors text-txt-4 hover:text-primary-300" type="button">
            {t("footer.terms")}
          </button>
          <span className="text-[10px] font-mono text-txt-4">{t("common.encrypted")}</span>
        </div>
      </div>
    </div>
  );
}

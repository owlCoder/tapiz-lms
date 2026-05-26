import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { LogoMark } from "../../../shared/components/icons";

export function ChangelogNav() {
  const { t } = useTranslation("misc");

  return (
    <header className="border-b border-border bg-ink-200">
      <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <LogoMark size={24} className="bg-primary-900 text-white" />
          <span className="font-display font-bold text-sm text-txt-1">Tapiz LMS</span>
          <span className="text-[10px] font-mono text-txt-4">{t("changelog.path")}</span>
        </Link>
        <Link to="/" className="text-sm transition-colors text-txt-3 hover:text-primary-300">
          ← {t("changelog.back")}
        </Link>
      </div>
    </header>
  );
}

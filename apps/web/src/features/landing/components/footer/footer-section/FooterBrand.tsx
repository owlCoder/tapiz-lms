import { useNamespace } from "../../../../../i18n/useNamespace";
import { LogoMark } from "@tapizlabs/ui";

export function FooterBrand() {
  const { t } = useNamespace("landing");

  return (
    <div className="max-w-xs">
      <div className="flex items-center gap-2.5 mb-4">
        <LogoMark size={28} />
        <span className="font-display font-bold text-base tracking-tight text-txt-1">Tapiz LMS</span>
      </div>
      <p className="font-mono text-xs leading-relaxed text-txt-4">{t("footer.tagline")}</p>
      <div className="flex items-center gap-2 mt-5">
        <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
        <a
          href="https://status.tapiz.site"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] font-mono tracking-widest transition-colors text-txt-4 hover:text-primary-300"
        >
          {t("footer.status")}
        </a>
      </div>
    </div>
  );
}


import { ChevronDown, HelpCircle, Mail } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { BRAND } from "../../../../config/brand";
import { SectionTitle } from "../site/SectionTitle";
import { SiteButton } from "../site/SiteButton";

const FAQ = ["account", "attendance", "points", "languages", "android", "source"] as const;

export function FaqSection() {
  const { t } = useNamespace("landing");

  return (
    <section id="faq" className="site-wrap site-section home-faq" aria-labelledby="faq-title">
      <div>
        <SectionTitle
          id="faq-title"
          icon={<HelpCircle size={13} />}
          eyebrow={t("navbar.faq")}
          title={t("home.faq.title")}
          text={t("home.faq.lead")}
        />
        <SiteButton to={`mailto:${BRAND.supportEmail}`} icon={<Mail size={17} />}>{t("home.faq.contact")}</SiteButton>
      </div>
      <div className="home-faq__list">
        {FAQ.map((key, index) => (
          <details key={key} open={index === 0}>
            <summary>
              {t(`home.faq.${key}.q`)}
              <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <p>{t(`home.faq.${key}.a`)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

import { Download, Globe, GraduationCap, Lock, Play, Shield, Smartphone } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SiteButton } from "../site/SiteButton";
import { HomePreview } from "./HomePreview";

const FACTS = [
  ["languages", Globe],
  ["android", Smartphone],
  ["export", Download],
  ["twoFactor", Shield],
] as const;

export function HomeHero() {
  const { t } = useNamespace("landing");

  return (
    <section className="site-wrap home-hero">
      <div className="home-hero__text">
        <p className="site-eyebrow">
          <span aria-hidden="true"><GraduationCap size={13} /></span>
          {t("home.eyebrow")}
        </p>
        <h1>
          {t("home.titleStart")} <mark>{t("home.titleAccent")}</mark>
        </h1>
        <p className="home-hero__lead">{t("home.lead")}</p>
        <div className="site-actions">
          <SiteButton to="/login" variant="lime" icon={<Lock size={17} />}>{t("home.signIn")}</SiteButton>
          <SiteButton to="/product-tour" icon={<Play size={17} />}>{t("navbar.productTour")}</SiteButton>
        </div>
        <ul className="home-hero__facts">
          {FACTS.map(([key, Icon]) => (
            <li key={key}>
              <Icon size={16} aria-hidden="true" />
              {t(`home.facts.${key}`)}
            </li>
          ))}
        </ul>
      </div>
      <HomePreview />
    </section>
  );
}

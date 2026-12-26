import { Mail, University, UserPlus } from "@tapizlabs/ui";
import { BRAND } from "../../../config/brand";
import { useNamespace } from "../../../i18n/useNamespace";
import { PageHero, SiteButton } from "../../landing";

type Stat = { value: string; label: string };

export function IntegrationHero() {
  const { t } = useNamespace("integration");
  const stats = t("overview.stats", { returnObjects: true }) as Stat[];

  return (
    <PageHero
      icon={<University size={13} />}
      eyebrow={t("hero.pill")}
      title={t("hero.title")}
      intro={t("hero.description")}
      actions={(
        <>
          <SiteButton to="/register" variant="lime" icon={<UserPlus size={17} />}>{t("hero.tryFreeCta")}</SiteButton>
          <SiteButton to={`mailto:${BRAND.supportEmail}`} icon={<Mail size={17} />}>{t("hero.contactCta")}</SiteButton>
        </>
      )}
      aside={(
        <dl className="site-facts">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
    />
  );
}

import { Play } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { PageHero } from "../../landing";

const STAT_KEYS = ["roles", "screens", "setup"] as const;

export function ProductTourHero() {
  const { t } = useNamespace("productTour");

  return (
    <PageHero
      icon={<Play size={12} />}
      eyebrow={t("hero.pill")}
      title={t("hero.title")}
      intro={t("hero.description")}
      aside={(
        <>
          <dl className="site-facts is-three">
            {STAT_KEYS.map((key) => (
              <div key={key}>
                <dt>{t(`hero.stats.${key}.label`)}</dt>
                <dd>{t(`hero.stats.${key}.value`)}</dd>
              </div>
            ))}
          </dl>
          <p className="site-hero__note">{t("hero.note")}</p>
        </>
      )}
    />
  );
}

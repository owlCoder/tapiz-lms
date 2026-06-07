import { useMemo, useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FeaturesContent, FeaturesTabBar, createFeatureTabs } from "./features-panel";

export function Features() {
  const { t } = useNamespace("landing");
  const [active, setActive] = useState(0);
  const tabs = useMemo(() => createFeatureTabs(t), [t]);
  const tab = tabs[active] ?? tabs[0];

  return (
    <section id="features" className="landing-section px-4 py-16 sm:px-6 sm:py-24">
      <div className="landing-container">
        <div className="mb-14 max-w-3xl">
          <div className="landing-eyebrow mb-3">{t("features.kicker")}</div>
          <h2 className="landing-headline max-w-3xl text-[clamp(2rem,4.2vw,3.6rem)]">
            {t("features.headline")}
          </h2>
          <p className="landing-copy mt-4 max-w-2xl text-base">{t("features.description")}</p>
        </div>

        <FeaturesTabBar tabs={tabs} active={active} onChange={setActive} />
        <FeaturesContent tab={tab} active={active} />
      </div>
    </section>
  );
}

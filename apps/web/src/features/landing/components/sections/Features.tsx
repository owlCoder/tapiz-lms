import { useMemo, useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FeaturesContent, FeaturesTabBar, createFeatureTabs } from "./features-panel";

export function Features() {
  const { t } = useNamespace("landing");
  const [active, setActive] = useState(0);
  const tabs = useMemo(() => createFeatureTabs(t), [t]);
  const tab = tabs[active] ?? tabs[0];

  return (
    <section id="features" className="bg-ink-100 px-4 py-12 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14">
          <div className="kicker mb-3 text-primary-300">{t("features.kicker")}</div>
          <h2 className="max-w-lg font-display text-[clamp(1.8rem,4vw,3rem)] font-bold leading-tight tracking-[-0.03em] text-txt-1">
            {t("features.headline")}
          </h2>
          <p className="mt-3 max-w-md text-sm text-txt-3">{t("features.description")}</p>
        </div>

        <FeaturesTabBar tabs={tabs} active={active} onChange={setActive} />
        <FeaturesContent tab={tab} active={active} />
      </div>
    </section>
  );
}

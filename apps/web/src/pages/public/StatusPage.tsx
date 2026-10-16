import { useLayoutEffect } from "react";
import { Clock, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import {
  CORE_COMPONENTS,
  INTEGRATION_COMPONENTS,
  StatusComponentGroup,
  StatusInfoCard,
  StatusOverview,
  useStatusView,
  useSystemStatusQuery,
} from "../../features/status";
import { InfoPageShell } from "./info/InfoPageShell";
import { Eyebrow } from "../../features/landing/components/primitives/Eyebrow";
import "../../features/landing/styles/effects.css";
import "../../features/status/styles/status.css";

export default function StatusPage() {
  const { t } = useNamespace("misc");
  useNamespace("landing");
  const { data, isLoading, isError, isFetching, refetch } = useSystemStatusQuery();
  const view = useStatusView(data, isLoading, isError);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <>
      <SEOHead title={t("status.title")} description={t("status.intro")} canonical="/status" />
      <InfoPageShell className="st-page">
          <section className="st-hero">
            <div className="lp-container">
              <StatusOverview
                view={view}
                isError={isError}
                isRefreshing={isFetching}
                onRefresh={() => { void refetch(); }}
                t={t}
              />
            </div>
          </section>

          <section className="lp-section st-body">
            <div className="lp-container">
              <header className="st-section-head">
                <Eyebrow>{t("status.sections.componentsKicker")}</Eyebrow>
                <h2>{t("status.sections.components")}</h2>
                <p>{t("status.componentsIntro")}</p>
              </header>

              <div className="st-layout">
                <div className="st-groups">
                  <StatusComponentGroup label={t("status.sections.core")} keys={CORE_COMPONENTS} view={view} t={t} />
                  <StatusComponentGroup label={t("status.sections.integrations")} keys={INTEGRATION_COMPONENTS} view={view} t={t} />
                </div>
                <aside className="st-aside">
                  <StatusInfoCard
                    icon={<Shield size={18} />}
                    title={t("status.maintenanceTitle")}
                    description={t("status.maintenanceDescription")}
                  />
                  <StatusInfoCard
                    icon={<Clock size={18} />}
                    title={t("status.incidentsTitle")}
                    description={t("status.incidentsDescription")}
                    link={{ href: "https://status.tapiz.site", label: t("status.fullStatusLink") }}
                  />
                </aside>
              </div>
            </div>
          </section>
      </InfoPageShell>
    </>
  );
}

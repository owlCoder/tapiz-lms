import { useLayoutEffect } from "react";
import { Activity, Clock } from "@tapizlabs/ui";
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
import { SectionTitle, SiteLayout } from "../../features/landing";
import "../../features/status/styles/status.css";

export default function StatusPage() {
  const { t } = useNamespace("misc");
  const { data, isLoading, isError, isFetching, refetch } = useSystemStatusQuery();
  const view = useStatusView(data, isLoading, isError);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <SiteLayout className="st-page">
      <SEOHead title={t("status.title")} description={t("status.intro")} canonical="/status" />
      <section className="site-wrap site-hero">
        <StatusOverview
          view={view}
          isError={isError}
          isRefreshing={isFetching}
          onRefresh={() => { void refetch(); }}
          t={t}
        />
      </section>

      <section className="site-wrap site-section">
        <SectionTitle
          icon={<Activity size={13} />}
          eyebrow={t("status.sections.componentsKicker")}
          title={t("status.sections.components")}
          text={t("status.componentsIntro")}
        />

        <div className="st-groups">
          <StatusComponentGroup label={t("status.sections.core")} keys={CORE_COMPONENTS} view={view} t={t} />
          <StatusComponentGroup label={t("status.sections.integrations")} keys={INTEGRATION_COMPONENTS} view={view} t={t} />
        </div>
        <StatusInfoCard
          icon={<Clock size={18} />}
          title={t("status.incidentsTitle")}
          description={t("status.incidentsDescription")}
        />
      </section>
    </SiteLayout>
  );
}

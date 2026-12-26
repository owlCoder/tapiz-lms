import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { History } from "@tapizlabs/ui";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { ensureNamespace } from "../../i18n/config";
import { PageHero, SiteLayout } from "../../features/landing";
import {
  ChangelogEmptyState,
  ChangelogSkeleton,
  LatestRelease,
  ReleaseTimeline,
  useChangelogReleases,
} from "./changelog";
import "../../features/landing/styles/documents.css";

export default function ChangelogPage() {
  const { releases, loading } = useChangelogReleases();
  const { t } = useTranslation("misc");

  useEffect(() => {
    ensureNamespace("changelog");
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <SiteLayout>
      <SEOHead title={t("changelog.title")} description={t("changelog.subtitle")} canonical="/changelog" />
      <PageHero
        icon={<History size={13} />}
        eyebrow={t("changelog.label")}
        title={t("changelog.title")}
        intro={t("changelog.subtitle")}
        aside={releases.length > 0 ? <LatestRelease release={releases[0]} /> : undefined}
      />
      <section className="site-wrap site-section">
        {loading && <ChangelogSkeleton />}
        {!loading && releases.length === 0 && <ChangelogEmptyState />}
        {!loading && releases.length > 0 && <ReleaseTimeline releases={releases} />}
      </section>
    </SiteLayout>
  );
}

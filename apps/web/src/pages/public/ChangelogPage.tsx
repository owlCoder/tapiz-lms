import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { ensureNamespace } from "../../i18n/config";
import { InfoPageHero, InfoPageShell } from "./info/InfoPageShell";
import {
  ChangelogEmptyState,
  ChangelogSkeleton,
  ReleaseTimeline,
  useChangelogReleases,
} from "./changelog";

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
    <>
      <SEOHead title={t("changelog.title")} description={t("changelog.subtitle")} canonical="/changelog" />
      <InfoPageShell>
        <InfoPageHero eyebrow={t("changelog.label")} title={t("changelog.title")} intro={t("changelog.subtitle")} />
        <section className="ip-body">
          <div className="lp-container">
            {loading && <ChangelogSkeleton />}
            {!loading && releases.length === 0 && <ChangelogEmptyState />}
            {!loading && releases.length > 0 && <ReleaseTimeline releases={releases} />}
          </div>
        </section>
      </InfoPageShell>
    </>
  );
}

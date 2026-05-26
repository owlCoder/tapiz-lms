import { useEffect } from "react";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { ensureNamespace } from "../../i18n/config";
import {
  ChangelogEmptyState,
  ChangelogIntro,
  ChangelogNav,
  ChangelogSkeleton,
  ReleaseTimeline,
  useChangelogReleases,
} from "./changelog";

export default function ChangelogPage() {
  const { releases, loading } = useChangelogReleases();

  useEffect(() => {
    ensureNamespace("changelog");
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <>
      <SEOHead title="Changelog" description="Istorija promena i novih funkcionalnosti Tapiz LMS platforme." canonical="/changelog" />
      <div className="min-h-screen bg-ink-100">
        <ChangelogNav />
        <div className="max-w-4xl mx-auto px-6 py-12">
          <ChangelogIntro />
          {loading && <ChangelogSkeleton />}
          {!loading && releases.length === 0 && <ChangelogEmptyState />}
          {!loading && releases.length > 0 && <ReleaseTimeline releases={releases} />}
        </div>
      </div>
    </>
  );
}

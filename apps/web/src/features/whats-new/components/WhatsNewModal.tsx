import { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { BaseModal, Button, ChevronLeft, ChevronRight, History, Megaphone, Check } from "@tapizlabs/ui";
import { ProgressBar } from "../../onboarding/components/ProgressBar";
import { useChangelogReleases } from "../../../pages/public/changelog/useChangelogReleases";
import { shouldShowWhatsNew, markWhatsNewSeen } from "../storage";
import { illustrationMap } from "./illustrations/illustrationMap";
import { WhatsNewChanges } from "./WhatsNewChanges";
import { WhatsNewHero } from "./WhatsNewHero";
import "../../../shared/components/ui/week-strip.css";
import "./whats-new.css";

export interface WhatsNewModalProps {
  /** Set true to force the modal open regardless of the seen/expiry gate (e.g. a "what's new" sidebar button). */
  forceOpen?: boolean;
  /** Called once the forced open has been shown, so the caller can reset its trigger state. */
  onForceOpenHandled?: () => void;
}

export function WhatsNewModal({ forceOpen = false, onForceOpenHandled }: WhatsNewModalProps = {}) {
  const { t } = useTranslation(["misc", "changelog"]);
  const { releases, loading } = useChangelogReleases();
  const [dismissed, setDismissed] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const latestRelease = releases[0] ?? null;
  const isOpen = forceOpen || (!dismissed && !loading && latestRelease != null && shouldShowWhatsNew(latestRelease));

  if (!latestRelease) return null;

  const handleDismiss = () => {
    markWhatsNewSeen(latestRelease.version);
    setDismissed(true);
    onForceOpenHandled?.();
  };

  const highlights = latestRelease.highlights ?? [];
  const totalSlides = highlights.length;
  const isFirstSlide = slideIndex === 0;
  const isLastSlide = slideIndex === totalSlides - 1;
  const highlight = highlights[slideIndex];

  const changelogLink = (
    <Link to="/changelog" onClick={handleDismiss} className="whatsnew-log">
      <History size={15} />
      {t("misc:whatsNew.viewChangelogLink")}
    </Link>
  );
  const dismiss = <Button icon={<Check size={16} />} onClick={handleDismiss}>{t("misc:whatsNew.dismissButton")}</Button>;

  const footer = (
    <>
      {changelogLink}
      {highlight && !isFirstSlide && (
        <Button variant="outline-secondary" icon={<ChevronLeft size={14} />} onClick={() => setSlideIndex((i) => i - 1)}>
          {t("misc:whatsNew.back")}
        </Button>
      )}
      {highlight && !isLastSlide ? (
        <Button iconRight={<ChevronRight size={14} />} onClick={() => setSlideIndex((i) => i + 1)}>
          {t("misc:whatsNew.next")}
        </Button>
      ) : dismiss}
    </>
  );

  const Illustration = highlight ? illustrationMap[highlight.image] : undefined;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={!highlight || isLastSlide ? handleDismiss : () => {}}
      title={t("misc:whatsNew.title")}
      icon={<Megaphone size={18} />}
      size="lg"
      footer={footer}
    >
      {highlight ? (
        <div className="flex flex-col gap-4">
          {Illustration && (
            <Suspense fallback={<svg width="640" height="360" viewBox="0 0 640 360" className="w-full rounded-lg border border-border" aria-hidden="true" />}>
              <Illustration />
            </Suspense>
          )}
          <div>
            <h3 className="font-display text-base font-semibold text-txt-1">
              {t(`changelog:${highlight.titleKey}`, { defaultValue: highlight.titleKey })}
            </h3>
            <p className="text-sm text-txt-2 leading-relaxed mt-1">
              {t(`changelog:${highlight.descriptionKey}`, { defaultValue: highlight.descriptionKey })}
            </p>
          </div>

          {totalSlides > 1 && <ProgressBar current={slideIndex} total={totalSlides} />}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <WhatsNewHero version={latestRelease.version} date={latestRelease.date} />
          <WhatsNewChanges changes={latestRelease.changes} />
        </div>
      )}
    </BaseModal>
  );
}

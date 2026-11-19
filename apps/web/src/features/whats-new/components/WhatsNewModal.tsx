import { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { BaseModal, Button, ChevronLeft, ChevronRight, Megaphone, Check } from "@tapizlabs/ui";
import { ProgressBar } from "../../onboarding/components/ProgressBar";
import { TypeBadge } from "../../../pages/public/changelog/TypeBadge";
import { useChangelogReleases } from "../../../pages/public/changelog/useChangelogReleases";
import { shouldShowWhatsNew, markWhatsNewSeen } from "../storage";
import { illustrationMap } from "./illustrations/illustrationMap";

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

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={!highlight || isLastSlide ? handleDismiss : () => {}}
      title={t("misc:whatsNew.title")}
      icon={<Megaphone size={18} />}
      size="lg"
    >
      {highlight ? (
        <div className="flex flex-col gap-4">
          {(() => {
            const Illustration = illustrationMap[highlight.image];
            return Illustration ? (
              <Suspense fallback={<svg width="640" height="360" viewBox="0 0 640 360" className="w-full rounded-lg border border-border" aria-hidden="true" />}>
                <Illustration />
              </Suspense>
            ) : null;
          })()}
          <div>
            <h3 className="font-display text-base font-semibold text-txt-1">
              {t(`changelog:${highlight.titleKey}`, { defaultValue: highlight.titleKey })}
            </h3>
            <p className="text-sm text-txt-2 leading-relaxed mt-1">
              {t(`changelog:${highlight.descriptionKey}`, { defaultValue: highlight.descriptionKey })}
            </p>
          </div>

          {totalSlides > 1 && <ProgressBar current={slideIndex} total={totalSlides} />}

          <div className="flex items-center justify-between gap-3 pt-1">
            <Link to="/changelog" onClick={handleDismiss} className="text-primary-300 hover:text-primary-400 text-sm">
              {t("misc:whatsNew.viewChangelogLink")}
            </Link>
            <div className="flex items-center gap-2">
              {!isFirstSlide && (
                <Button variant="outline-secondary" icon={<ChevronLeft size={14} />} onClick={() => setSlideIndex((i) => i - 1)}>
                  {t("misc:whatsNew.back")}
                </Button>
              )}
              {isLastSlide ? (
                <Button icon={<Check size={16} />} onClick={handleDismiss}>{t("misc:whatsNew.dismissButton")}</Button>
              ) : (
                <Button iconRight={<ChevronRight size={14} />} onClick={() => setSlideIndex((i) => i + 1)}>
                  {t("misc:whatsNew.next")}
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            {latestRelease.changes.map((change) => (
              <div key={change.key} className="flex items-start gap-3">
                <TypeBadge
                  type={change.type}
                  label={t(`misc:changelog.badges.${change.type}`, { defaultValue: change.type.toUpperCase() })}
                />
                <span className="text-sm leading-snug text-txt-2">
                  {t(`changelog:${change.key}`, { defaultValue: change.key })}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <Link to="/changelog" onClick={handleDismiss} className="text-primary-300 hover:text-primary-400 text-sm">
              {t("misc:whatsNew.viewChangelogLink")}
            </Link>
            <Button icon={<Check size={16} />} onClick={handleDismiss}>{t("misc:whatsNew.dismissButton")}</Button>
          </div>
        </div>
      )}
    </BaseModal>
  );
}

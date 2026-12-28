import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { BaseModal, Button, Check, ChevronLeft, ChevronRight, History, Megaphone } from "@tapizlabs/ui";
import { useChangelogReleases } from "../../../pages/public/changelog/useChangelogReleases";
import { formatChangelogDate } from "../../../pages/public/changelog/utils";
import { shouldShowWhatsNew, markWhatsNewSeen } from "../storage";
import { WhatsNewChanges } from "./WhatsNewChanges";
import { WhatsNewDots } from "./WhatsNewDots";
import { WhatsNewSlide } from "./WhatsNewSlide";
import "./whats-new.css";

export interface WhatsNewModalProps {
  /** Set true to open regardless of the seen/expiry gate (the "what's new" menu entry). */
  forceOpen?: boolean;
  /** Called once the forced open has been closed, so the caller can reset its trigger state. */
  onForceOpenHandled?: () => void;
}

export function WhatsNewModal({ forceOpen = false, onForceOpenHandled }: WhatsNewModalProps = {}) {
  const { t, i18n } = useTranslation(["misc", "changelog"]);
  const { releases, loading } = useChangelogReleases();
  const [dismissed, setDismissed] = useState(false);
  const [slide, setSlide] = useState<{ index: number; direction: "next" | "back" }>({ index: 0, direction: "next" });

  const release = releases[0] ?? null;
  const isOpen = forceOpen || (!dismissed && !loading && release != null && shouldShowWhatsNew(release));

  if (!release) return null;

  const dismiss = () => {
    markWhatsNewSeen(release.version);
    setDismissed(true);
    onForceOpenHandled?.();
  };

  const highlights = release.highlights ?? [];
  const highlight = highlights[slide.index];
  const isLast = slide.index >= highlights.length - 1;
  const goTo = (index: number) =>
    setSlide((from) => ({ index, direction: index >= from.index ? "next" : "back" }));

  const footer = (
    <>
      <Link to="/changelog" onClick={dismiss} className="whatsnew-log">
        <History size={15} />
        {t("misc:whatsNew.viewChangelogLink")}
      </Link>
      {highlights.length > 1 && (
        <Button variant="outline-secondary" icon={<ChevronLeft size={14} />} disabled={slide.index === 0} onClick={() => goTo(slide.index - 1)}>
          {t("misc:whatsNew.back")}
        </Button>
      )}
      {isLast ? (
        <Button icon={<Check size={16} />} onClick={dismiss}>{t("misc:whatsNew.dismissButton")}</Button>
      ) : (
        <Button iconRight={<ChevronRight size={14} />} onClick={() => goTo(slide.index + 1)}>{t("misc:whatsNew.next")}</Button>
      )}
    </>
  );

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={dismiss}
      title={t("misc:whatsNew.title")}
      subtitle={`v${release.version} · ${formatChangelogDate(release.date, i18n.language)}`}
      icon={<Megaphone size={18} />}
      size="xl"
      footer={footer}
      xShown
      closeLabel={t("common:common.close")}
    >
      {highlight ? (
        <>
          <WhatsNewSlide
            key={slide.index}
            image={highlight.image}
            title={t(`changelog:${highlight.titleKey}`, { defaultValue: highlight.titleKey })}
            description={t(`changelog:${highlight.descriptionKey}`, { defaultValue: highlight.descriptionKey })}
            direction={slide.direction}
          />
          {highlights.length > 1 && <WhatsNewDots current={slide.index} total={highlights.length} onGo={goTo} />}
        </>
      ) : (
        <WhatsNewChanges changes={release.changes} />
      )}
    </BaseModal>
  );
}

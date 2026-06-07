import { useNamespace } from "../../../../i18n/useNamespace";
import {
  AnalyticsCard,
  AttendanceCard,
  BentoCard,
  QrSecurityCard,
  ScoresCard,
  useInView,
  type BentoCardModel,
} from "./bento-section";

export function BentoSection() {
  const { t } = useNamespace("landing");
  const { ref: sectionRef, inView } = useInView(0.1);

  const cards: BentoCardModel[] = [
    {
      title: t("bento.attendance.title"),
      accent: "var(--color-primary-400)",
      sub: t("bento.attendance.description"),
      content: <AttendanceCard inView={inView} />,
    },
    {
      title: t("bento.scores.title"),
      accent: "var(--color-signal-400)",
      sub: t("bento.scores.description"),
      content: <ScoresCard inView={inView} />,
    },
    {
      title: t("bento.qrSecurity.title"),
      accent: "var(--landing-text)",
      sub: t("bento.qrSecurity.description"),
      content: <QrSecurityCard inView={inView} />,
    },
    {
      title: t("bento.analytics.title"),
      accent: "var(--color-good)",
      sub: t("bento.analytics.description"),
      content: <AnalyticsCard inView={inView} />,
    },
  ];

  return (
    <section ref={sectionRef} className="landing-section landing-section-alt px-4 py-16 sm:px-6 sm:py-24">
      <div className="landing-container">
        <div className="mb-16 grid grid-cols-1 items-end gap-8 lg:grid-cols-2">
          <div>
            <div className="landing-eyebrow mb-4">{t("bento.kicker")}</div>
            <h2 className="landing-headline text-[clamp(2rem,4.2vw,3.7rem)]">
              {t("bento.headline")}
            </h2>
          </div>
          <p className="landing-copy text-base">{t("bento.description")}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <BentoCard key={card.title} card={card} />
          ))}
        </div>
      </div>
    </section>
  );
}

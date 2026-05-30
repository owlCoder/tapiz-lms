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
      accent: "#378ADD",
      sub: t("bento.attendance.description"),
      content: <AttendanceCard inView={inView} />,
    },
    {
      title: t("bento.scores.title"),
      accent: "#BA7517",
      sub: t("bento.scores.description"),
      content: <ScoresCard inView={inView} />,
    },
    {
      title: t("bento.qrSecurity.title"),
      accent: "#534AB7",
      sub: t("bento.qrSecurity.description"),
      content: <QrSecurityCard inView={inView} />,
    },
    {
      title: t("bento.analytics.title"),
      accent: "#1D9E75",
      sub: t("bento.analytics.description"),
      content: <AnalyticsCard inView={inView} />,
    },
  ];

  return (
    <section ref={sectionRef} className="py-24 px-4 sm:px-6 bg-ink-100">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16 items-end">
          <div>
            <div className="kicker text-primary-300 mb-4">{t("bento.kicker")}</div>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.5rem)] font-bold tracking-[-0.04em] leading-[1.02] text-txt-1">
              <span className="shimmer-text">{t("bento.headline")}</span>
            </h2>
          </div>
          <div>
            <p className="text-base leading-relaxed text-txt-3">{t("bento.description")}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border">
          {cards.map((card) => (
            <BentoCard key={card.title} card={card} />
          ))}
        </div>
      </div>
    </section>
  );
}

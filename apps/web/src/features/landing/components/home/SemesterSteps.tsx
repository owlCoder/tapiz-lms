import { Calendar, ClipboardCheck, History, QrCode, Trophy } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionTitle } from "../site/SectionTitle";
import { WeekStrip } from "../../../../shared/components/ui/WeekStrip";

const STEPS = [
  ["before", Calendar, 1],
  ["teaching", QrCode, 6],
  ["checks", ClipboardCheck, 11],
  ["end", Trophy, 15],
] as const;

/** The semester as four stages, each with its place on the week strip. */
export function SemesterSteps() {
  const { t } = useNamespace("landing");

  return (
    <section id="flow" className="site-wrap site-section" aria-labelledby="flow-title">
      <SectionTitle
        id="flow-title"
        icon={<History size={13} />}
        eyebrow={t("home.steps.eyebrow")}
        title={t("home.steps.title")}
        text={t("home.steps.text")}
      />
      <ol className="home-steps">
        {STEPS.map(([key, Icon, week]) => (
          <li key={key}>
            <span className="home-icon" aria-hidden="true"><Icon size={20} /></span>
            <p className="home-steps__when">{t(`home.steps.${key}.when`)}</p>
            <h3>{t(`home.steps.${key}.title`)}</h3>
            <ul className="home-checks">
              {(t(`home.steps.${key}.points`, { returnObjects: true }) as string[]).map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <WeekStrip current={week} />
          </li>
        ))}
      </ol>
    </section>
  );
}

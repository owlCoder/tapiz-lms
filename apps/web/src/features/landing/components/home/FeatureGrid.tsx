import { BarChart, Bell, Calendar, CheckSquare, FileUpload, Layers, QrCode, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionTitle } from "../site/SectionTitle";
import { AttendanceMock } from "./AttendanceMock";
import { ScoreMock } from "./ScoreMock";

const FEATURES = [
  ["attendance", QrCode],
  ["points", Table],
  ["quizzes", CheckSquare],
  ["materials", Layers],
  ["practical", FileUpload],
  ["announcements", Bell],
  ["exams", Calendar],
  ["analytics", BarChart],
] as const;

/** Eight features; the two used every week are wide and show a drawing of their screen. */
export function FeatureGrid() {
  const { t } = useNamespace("landing");

  return (
    <section id="features" className="site-wrap site-section" aria-labelledby="features-title">
      <SectionTitle
        id="features-title"
        icon={<Layers size={13} />}
        eyebrow={t("navbar.features")}
        title={t("home.features.title")}
        text={t("home.features.lead")}
      />
      <div className="home-features">
        {FEATURES.map(([key, Icon]) => {
          const wide = key === "attendance" || key === "points";
          return (
            <article key={key} className={`home-card ${wide ? "is-wide" : ""}`}>
              <header>
                <span className="home-icon" aria-hidden="true"><Icon size={20} /></span>
                <h3>{t(`home.features.${key}.title`)}</h3>
              </header>
              <p>{t(`home.features.${key}.text`)}</p>
              {key === "attendance" ? <AttendanceMock /> : null}
              {key === "points" ? <ScoreMock /> : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

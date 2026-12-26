import { Calendar, CheckCircle, Clock, QrCode, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SemesterTrack } from "../../../../shared/components/ui/SemesterTrack";

/** An invented semester, showing what a student sees: the weeks, what is due, points and attendance. */
export function HomePreview() {
  const { t } = useNamespace("landing");

  return (
    <div className="home-preview">
      <figure className="home-preview__card">
        <figcaption>
          <span>{t("home.preview.caption")}</span>
          <span className="home-pill">
            <Clock size={13} aria-hidden="true" />
            {t("home.preview.week")}
          </span>
        </figcaption>
        <SemesterTrack
          weeks={15}
          current={12}
          label={t("home.preview.label")}
          marks={[
            { week: 7, label: t("home.preview.midterm"), tone: "plan" },
            { week: 12, label: t("home.preview.today"), tone: "now" },
            { week: 15, label: t("home.preview.exam"), tone: "exam" },
          ]}
        />
        <ul>
          {(["quiz", "project", "exam"] as const).map((key) => (
            <li key={key}>
              <Calendar size={16} aria-hidden="true" />
              <span>{t(`home.preview.items.${key}.title`)}</span>
              <em>{t(`home.preview.items.${key}.when`)}</em>
            </li>
          ))}
        </ul>
      </figure>

      <div className="home-preview__stats">
        <div className="home-preview__stat">
          <p>
            <Table size={15} aria-hidden="true" />
            {t("home.preview.points.title")}
          </p>
          <strong>{t("home.preview.points.value")}</strong>
          <span className="home-meter" aria-hidden="true">
            <i style={{ width: "62%" }} />
            <b style={{ left: "51%" }} />
          </span>
          <small>{t("home.preview.points.threshold")}</small>
        </div>
        <div className="home-preview__stat is-night">
          <p>
            <QrCode size={15} aria-hidden="true" />
            {t("home.preview.attendance.title")}
          </p>
          <strong>{t("home.preview.attendance.value")}</strong>
          <small>
            <CheckCircle size={14} aria-hidden="true" />
            {t("home.preview.attendance.state")}
          </small>
        </div>
      </div>
    </div>
  );
}

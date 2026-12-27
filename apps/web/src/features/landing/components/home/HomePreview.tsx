import { CheckCircle, QrCode, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ExampleAgenda } from "../../../../shared/components/ui/ExampleAgenda";

/** Invented data, showing what a student sees: what comes next, points and attendance. */
export function HomePreview() {
  const { t } = useNamespace("landing");

  return (
    <div className="home-preview">
      <div className="home-preview__card">
        <ExampleAgenda />
      </div>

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

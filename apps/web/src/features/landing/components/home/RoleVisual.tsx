import { useNamespace } from "../../../../i18n/useNamespace";

export type HomeRole = "students" | "teachers" | "institutions";

const ROWS = [
  ["A", 78, 8],
  ["B", 64, 7],
  ["C", 91, 10],
] as const;

const DEPARTMENTS = [
  ["a", 86],
  ["b", 72],
  ["c", 64],
] as const;

/** A small drawing of the screen each role works with. The figures are invented. */
export function RoleVisual({ role }: { role: HomeRole }) {
  const { t } = useNamespace("landing");

  if (role === "students") {
    return (
      <div className="home-visual" aria-hidden="true">
        <p>
          <span>{t("home.visual.next")}</span>
          <strong>{t("home.visual.missing")}</strong>
        </p>
        <span className="home-grades">
          {[6, 7, 8, 9, 10].map((grade) => (
            <i key={grade} className={grade < 8 ? "is-done" : grade === 8 ? "is-now" : ""}>{grade}</i>
          ))}
        </span>
      </div>
    );
  }

  if (role === "teachers") {
    return (
      <div className="home-visual" aria-hidden="true">
        {ROWS.map(([letter, points, grade]) => (
          <p key={letter}>
            <span>{t("home.visual.student", { letter })}</span>
            <span>{points}</span>
            <strong>{grade}</strong>
          </p>
        ))}
      </div>
    );
  }

  return (
    <div className="home-visual" aria-hidden="true">
      {DEPARTMENTS.map(([key, share]) => (
        <p key={key}>
          <span>{t(`home.visual.departments.${key}`)}</span>
          <span className="home-meter"><i style={{ width: `${share}%` }} /></span>
          <strong>{share}%</strong>
        </p>
      ))}
    </div>
  );
}

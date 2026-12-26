import { useNamespace } from "../../../../i18n/useNamespace";

const ROWS = [
  ["A", 18, 24, 36],
  ["B", 15, 21, 28],
  ["C", 20, 28, 43],
] as const;

export function ScoreMock() {
  const { t } = useNamespace("landing");

  return (
    <table className="home-mock home-mock--table" aria-hidden="true">
      <thead>
        <tr>
          {(["student", "lab", "midterm", "exam", "total"] as const).map((key) => (
            <th key={key}>{t(`home.features.points.columns.${key}`)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ROWS.map(([letter, lab, midterm, exam]) => (
          <tr key={letter}>
            <td>{letter}</td>
            <td>{lab}</td>
            <td>{midterm}</td>
            <td>{exam}</td>
            <td><b>{lab + midterm + exam}</b></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

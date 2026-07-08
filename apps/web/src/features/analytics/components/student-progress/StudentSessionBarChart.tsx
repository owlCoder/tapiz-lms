// Bar chart marking, per held session, whether the student was present (1) or absent (0).
import { Bar } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import { Info } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { StudentProgressPoint } from "../../utils/studentProgressSeries";

interface Props {
  points: StudentProgressPoint[];
}

export function StudentSessionBarChart({ points }: Props) {
  const { t } = useNamespace("analytics");

  if (points.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <Info size={28} className="text-txt-2 mb-2" />
        <p className="text-sm text-txt-3 mt-0.5">{t("studentProgress.sessions.noData")}</p>
      </div>
    );
  }

  const presentColor = getPrimary(700);
  const absentColor = getCssVar("--color-warn", "#d97706");

  return (
    <Bar
      data={{
        labels: points.map((p) => t("studentProgress.session", { number: p.sessionNumber })),
        datasets: [
          {
            label: t("studentProgress.sessions.dataset"),
            data: points.map((p) => (p.wasPresent ? 1 : 0)),
            backgroundColor: points.map((p) => (p.wasPresent ? presentColor : absentColor)),
            borderRadius: 3,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                ctx.parsed.y === 1
                  ? t("studentProgress.sessions.present")
                  : t("studentProgress.sessions.absent"),
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 1,
            ticks: {
              stepSize: 1,
              color: getCssVar("--color-txt-3"),
              callback: (value) =>
                value === 1
                  ? t("studentProgress.sessions.present")
                  : t("studentProgress.sessions.absent"),
            },
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
          },
          x: {
            ticks: { font: { size: 9 }, color: getCssVar("--color-txt-3") },
            grid: { display: false },
            border: { color: getCssVar("--color-txt-3") },
          },
        },
      }}
    />
  );
}


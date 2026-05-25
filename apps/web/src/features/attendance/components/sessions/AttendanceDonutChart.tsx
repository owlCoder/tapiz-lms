// Doughnut chart showing present vs absent ratio inside the attendance modal.
import { useTranslation } from "react-i18next";
import { Doughnut } from "react-chartjs-2";
import type { TooltipItem } from "chart.js";
import { getCssVar } from "../../../../utils/theme";

interface Props {
  presentCount: number;
  absentCount: number;
}

export function AttendanceDonutChart({ presentCount, absentCount }: Props) {
  const { t } = useTranslation("attendance");
  const total = presentCount + absentCount;
  if (total === 0) return null;

  const data = {
    labels: [t("donut.present"), t("donut.absent")],
    datasets: [{
      data: [presentCount, absentCount],
      backgroundColor: ["#009689", "#f0b100"],
      borderWidth: 0,
      cutout: "70%",
      borderRadius: 0,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: { font: { size: 12 }, color: getCssVar("--color-txt-3"), usePointStyle: true, boxWidth: 8 },
      },
      tooltip: {
        callbacks: {
          label: (item: TooltipItem<"doughnut">) => {
            const val = item.raw as number;
            const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
            return `${item.label}: ${val} (${pct}%)`;
          },
        },
      },
    },
  };

  return (
    <div className="p-4 flex justify-center" style={{ background: "var(--color-ink-300)" }}>
      <div className="w-40 h-40">
        <Doughnut data={data} options={options} />
      </div>
    </div>
  );
}

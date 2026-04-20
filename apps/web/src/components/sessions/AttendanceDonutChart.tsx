// Doughnut chart showing present vs absent ratio inside the attendance modal.
import { Doughnut } from "react-chartjs-2";
import type { TooltipItem } from "chart.js";

interface Props {
  presentCount: number;
  absentCount: number;
}

export function AttendanceDonutChart({ presentCount, absentCount }: Props) {
  const total = presentCount + absentCount;
  if (total === 0) return null;

  const data = {
    labels: ["Prisutni", "Odsutni"],
    datasets: [{
      data: [presentCount, absentCount],
      backgroundColor: ["#15803d", "#c2410c"],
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
        labels: { font: { size: 11 }, color: "#6b7280", usePointStyle: true, boxWidth: 8 },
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
    <div className="bg-gray-50 rounded-xl p-4 flex justify-center">
      <div className="w-40 h-40">
        <Doughnut data={data} options={options} />
      </div>
    </div>
  );
}

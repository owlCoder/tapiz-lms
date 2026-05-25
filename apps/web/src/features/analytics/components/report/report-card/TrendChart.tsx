import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { getPrimaryColor } from "../../../../../utils/attendance";
import type { SubjectReport } from "../../../../../shared/models/SubjectReport";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface TrendChartProps {
  report: SubjectReport;
  trendDatasetLabel: string;
}

export function TrendChart({ report, trendDatasetLabel }: TrendChartProps) {
  if (report.sessionAttendance.length === 0) {
    return <p className="py-4 text-center text-xs text-gray-400" />;
  }

  const data = {
    labels: report.sessionAttendance.map((session) => `T${session.sessionNumber}`),
    datasets: [{
      label: trendDatasetLabel,
      data: report.sessionAttendance.map((session) => session.pct),
      backgroundColor: report.sessionAttendance.map((session) =>
        session.pct >= 50 ? `${getPrimaryColor(600)}90` : "rgba(245,158,11,0.7)",
      ),
      borderRadius: 4,
      borderSkipped: false as const,
    }],
  };

  return (
    <div className="h-32 md:h-96">
      <Bar
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: {
              min: 0,
              max: 100,
              ticks: {
                callback: (value) => `${value}%`,
                font: { size: 10 },
                color: "rgba(148, 163, 184, 0.90)",
              },
              grid: { color: "rgba(148, 163, 184, 0.25)" },
            },
            x: {
              ticks: { font: { size: 10 }, color: "rgba(148, 163, 184, 0.90)" },
              grid: { display: false },
            },
          },
        }}
      />
    </div>
  );
}

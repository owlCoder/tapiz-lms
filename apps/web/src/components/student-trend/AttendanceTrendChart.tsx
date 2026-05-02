// Bar chart showing attendance grouped into buckets of 4 sessions.
import { Bar } from "react-chartjs-2";
import { Info } from "../icons";

interface Bucket {
  label: string;
  present: number;
  total: number;
}

interface Props {
  buckets: Bucket[];
  barColor: string;
  activeType: string | null;
}

export function AttendanceTrendChart({ buckets, barColor, activeType }: Props) {
  if (buckets.length <= 1) return null;

  return (
    <div>
      <div className="flex items-center gap-1 mb-2">
        <p className="text-xs text-gray-600">
          Trend prisustva (grupe od 4 termina{activeType ? ` · ${activeType}` : ""})
        </p>
        <div className="relative group">
          <Info size={12} className="text-gray-400 cursor-help" />
          <div className="absolute bottom-full left-0 mb-1 w-52 p-1.5 bg-gray-800 text-white text-[10px] rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
            {activeType
              ? `Prikazuje prisustvo za "${activeType}" u grupama od 4 uzastopne sesije`
              : "Prikazuje ukupno prisustvo u grupama od 4 uzastopne sesije (bez obzira na tip)"}
          </div>
        </div>
      </div>
      <Bar
        data={{
          labels: buckets.map((b) => b.label),
          datasets: [{ label: "Prisutan", data: buckets.map((b) => b.present), backgroundColor: barColor, borderRadius: 4 }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: true,
          animation: { duration: 300 },
          plugins: { legend: { display: false } },
          scales: {
            y: {
              beginAtZero: true,
              max: Math.max(...buckets.map((b) => b.total)) + 1,
              ticks: { stepSize: 1, color: "rgba(148,163,184,0.9)" },
              grid: { color: "rgba(148,163,184,0.2)" },
              border: { color: "rgba(148,163,184,0.9)" },
            },
            x: {
              ticks: { color: "rgba(148,163,184,0.9)", font: { size: 9 } },
              grid: { display: false },
              border: { color: "rgba(148,163,184,0.9)" },
            },
          },
        }}
      />
    </div>
  );
}

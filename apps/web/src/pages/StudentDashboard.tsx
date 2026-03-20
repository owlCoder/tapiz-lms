import { useEffect, useState } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, ArcElement,
} from "chart.js";
import { attendanceService } from "../services/attendanceService";
import { studentService } from "../services/studentService";
import { SubjectSelector } from "../components/ui/SubjectSelector";
import Layout from "../components/Layout";
import type { MyAttendance, Student } from "../types";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

function getPrimaryColor(shade: number): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-primary-${shade}`).trim() || "#175e8d";
}

function RadialProgress({ pct, size = 120 }: { pct: number; size?: number }) {
  const r = 46;
  const circ = 2 * Math.PI * r;
  const [progress, setProgress] = useState(0);
  useEffect(() => { const t = setTimeout(() => setProgress(pct), 200); return () => clearTimeout(t); }, [pct]);
  const color = progress >= 70 ? "var(--color-primary-700)" : progress >= 50 ? "#f59e0b" : "#ef4444";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="-rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" stroke="#f3f4f6" strokeWidth="8" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={circ - (circ * progress) / 100}
        style={{ transition: "stroke-dashoffset 1.2s ease, stroke 0.3s" }} />
    </svg>
  );
}

function AttendanceHeatmap({ attendances, totalSessions }: { attendances: MyAttendance[]; totalSessions: number }) {
  const attendedSet = new Set(attendances.map((a) => a.session.sessionNumber));
  const cells = Array.from({ length: totalSessions }, (_, i) => i + 1);
  return (
    <div>
      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Mapa prisustva po terminu</h4>
      <div className="flex flex-wrap gap-1.5">
        {cells.map((n) => {
          const present = attendedSet.has(n);
          return (
            <div
              key={n}
              title={`Termin ${n} — ${present ? "Prisutan" : "Izostao"}`}
              className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold transition-all duration-200 hover:scale-125 hover:z-10 cursor-default ${
                present ? "bg-primary-700 text-white shadow-sm" : "bg-gray-100 text-gray-400"
              }`}
              style={{ animation: "var(--animate-bounce-in)", animationDelay: `${n * 25}ms` }}
            >
              {n}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-3">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <div className="w-3 h-3 rounded bg-primary-700"></div>Prisutan
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <div className="w-3 h-3 rounded bg-gray-100 border border-gray-200"></div>Izostao
        </div>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const [attendances, setAttendances]     = useState<MyAttendance[]>([]);
  const [totalSessions, setTotalSessions] = useState(0);
  const [profile, setProfile]             = useState<Student | null>(null);
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [loading, setLoading]             = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    studentService.getMe().then((r) => setProfile(r.data)).finally(() => setProfileLoading(false));
  }, []);

  useEffect(() => {
    if (!subjectId) return;
    setLoading(true);
    attendanceService.getMy(subjectId)
      .then((r) => { setAttendances(r.data.attendances); setTotalSessions(r.data.totalSessions); })
      .catch(() => { setAttendances([]); setTotalSessions(0); })
      .finally(() => setLoading(false));
  }, [subjectId]);

  const attended = attendances.length;
  const pct      = totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0;
  const missing  = totalSessions - attended;
  const meetsRequirement = pct >= 70;
  const needed   = Math.max(0, Math.ceil(totalSessions * 0.7) - attended);

  const streak = (() => {
    if (!attendances.length) return 0;
    const sorted = [...attendances].sort((a, b) => b.session.sessionNumber - a.session.sessionNumber);
    let s = 0; let expected = sorted[0].session.sessionNumber;
    for (const a of sorted) { if (a.session.sessionNumber === expected) { s++; expected--; } else break; }
    return s;
  })();

  const p700 = getPrimaryColor(700);
  const doughnutData = {
    labels: ["Prisutan", "Izostao"],
    datasets: [{ data: [attended, missing], backgroundColor: [p700, "#f3f4f6"], borderColor: [p700, "#e5e7eb"], borderWidth: 1 }],
  };
  const allSessionNums = Array.from({ length: totalSessions }, (_, i) => i + 1);
  const attendedSet    = new Set(attendances.map((a) => a.session.sessionNumber));
  const barData = {
    labels: allSessionNums.map((n) => `T${n}`),
    datasets: [{
      label: "Prisustvo",
      data: allSessionNums.map((n) => (attendedSet.has(n) ? 1 : 0)),
      backgroundColor: allSessionNums.map((n) => (attendedSet.has(n) ? p700 : "#f3f4f6")),
      borderRadius: 4, borderSkipped: false,
    }],
  };

  const statCards = [
    { label: "Stopa prisustva", value: `${pct}%`, sub: `${attended}/${totalSessions} termina`, color: "text-primary-700" },
    { label: "Prisutan",        value: attended,   sub: "termina",     color: "text-emerald-600" },
    { label: "Izostao",         value: missing,    sub: "termina",     color: "text-red-500"     },
    { label: "Streak",          value: streak,     sub: "uzastopnih",  color: "text-amber-600"   },
  ];

  return (
    <Layout>
      <div className="space-y-5">
        {/* Welcome card */}
        {!profileLoading && profile && (
          <div
            className="rounded-2xl p-5 shadow-sm text-white overflow-hidden relative"
            style={{
              background: "linear-gradient(135deg, var(--color-primary-800) 0%, var(--color-primary-600) 100%)",
              animation: "var(--animate-blur-in)",
            }}
          >
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full opacity-10 bg-white" />
            <div className="absolute -right-2 -bottom-10 w-24 h-24 rounded-full opacity-10 bg-white" />
            <p className="text-primary-200 text-xs uppercase tracking-wider mb-1">Dobrodošli</p>
            <h2 className="text-xl font-bold" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
              {profile.firstName} {profile.lastName}
            </h2>
            <div
              className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-primary-200"
              style={{ animation: "var(--animate-fade-in-up)", animationDelay: "160ms" }}
            >
              <span>Smer: <span className="text-white font-medium">{profile.smer}</span></span>
              <span>Indeks: <span className="text-white font-medium">{profile.indexNumber}</span></span>
              <span>Upis: <span className="text-white font-medium">{profile.enrollmentYear}</span></span>
            </div>
          </div>
        )}

        {/* Subject selector */}
        <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Predmet</label>
          <SubjectSelector value={subjectId} onChange={setSubjectId} role="student" className="w-full sm:w-80" />
        </div>

        {loading && (
          <div className="flex items-center justify-center h-24 text-gray-400" style={{ animation: "var(--animate-fade-in)" }}>
            <svg className="animate-spin mr-2" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            Učitavanje...
          </div>
        )}

        {!loading && subjectId && (
          <>
            {/* Stat cards — staggered fade-in-up */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {statCards.map((k, i) => (
                <div
                  key={k.label}
                  className="card text-center py-4 card-hover"
                  style={{ animation: "var(--animate-count-up)", animationDelay: `${i * 80}ms` }}
                >
                  <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
                  <p className="text-xs text-gray-400 mt-1 uppercase tracking-wide">{k.label}</p>
                  <p className="text-xs text-gray-300 mt-0.5">{k.sub}</p>
                </div>
              ))}
            </div>

            {totalSessions > 0 && (
              <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "320ms" }}>
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="relative shrink-0">
                    <RadialProgress pct={pct} size={120} />
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold text-gray-900">{pct}%</span>
                      <span className="text-xs text-gray-400">prisustvo</span>
                    </div>
                  </div>
                  <div className="flex-1 w-full">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-gray-800">Ukupno prisustvo</span>
                      {meetsRequirement ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full"
                          style={{ animation: "var(--animate-scale-in)" }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                          Uslov ispunjen
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full"
                          style={{ animation: "var(--animate-scale-in)" }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                          Još {needed} do praga
                        </span>
                      )}
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                      <div
                        className="h-3 rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: pct >= 70 ? "var(--color-primary-700)" : pct >= 50 ? "#f59e0b" : "#ef4444",
                          transition: "width 1.2s ease",
                          animation: "var(--animate-progress-fill) 1.2s ease both",
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>0%</span><span className="text-amber-600 font-medium">70% (prag)</span><span>100%</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {totalSessions > 0 && (
              <div className="grid md:grid-cols-2 gap-5">
                <div className="card" style={{ animation: "var(--animate-slide-in-left)", animationDelay: "400ms" }}>
                  <h3 className="text-sm font-semibold text-gray-700 mb-1">Prisustvo po terminu</h3>
                  <p className="text-xs text-gray-400 mb-4">Obojena polja = prisutan</p>
                  <Bar data={barData} options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { display: false, min: 0, max: 1 }, x: { grid: { display: false }, ticks: { font: { size: 11 } } } } }} />
                </div>
                <div className="card flex flex-col items-center" style={{ animation: "var(--animate-slide-in-right)", animationDelay: "400ms" }}>
                  <h3 className="text-sm font-semibold text-gray-700 mb-1 self-start">Prisutan vs. Izostao</h3>
                  <p className="text-xs text-gray-400 mb-4 self-start">Ukupno {totalSessions} termina</p>
                  <div className="w-44 h-44">
                    <Doughnut data={doughnutData} options={{ plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 12 } } } }, cutout: "65%" }} />
                  </div>
                </div>
              </div>
            )}

            {totalSessions > 0 && (
              <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "500ms" }}>
                <AttendanceHeatmap attendances={attendances} totalSessions={totalSessions} />
              </div>
            )}

            {/* Attendance list */}
            <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "560ms" }}>
              <h3 className="text-sm font-semibold text-gray-700 mb-4">
                Evidentirani termini
                {attended > 0 && (
                  <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{attended}</span>
                )}
              </h3>
              {attendances.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">Nemate evidentiranih prisustva.</p>
              ) : (
                <div className="divide-y divide-gray-50">
                  {[...attendances]
                    .sort((a, b) => b.session.sessionNumber - a.session.sessionNumber)
                    .map((a, i) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between py-2.5 transition-colors hover:bg-gray-50 rounded-lg px-1"
                        style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${i * 30}ms` }}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center transition-transform hover:scale-110">
                            <span className="text-xs font-bold text-primary-700">#{a.session.sessionNumber}</span>
                          </div>
                          <span className="text-sm font-medium text-gray-800">Termin {a.session.sessionNumber}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">{new Date(a.recordedAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}</p>
                          <p className="text-xs text-gray-400">{new Date(a.recordedAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}</p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

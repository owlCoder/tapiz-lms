import { useEffect, useState } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, ArcElement,
} from "chart.js";
import { attendanceService } from "../../services/attendanceService";
import { studentService } from "../../services/studentService";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import Layout from "../../components/Layout";
import * as Icon from "../../components/icons";
import { AttendanceHeatmap } from "../../components/attendance/AttendanceHeatmap";
import { RadialProgress } from "../../components/attendance/RadialProgress";
import { getPrimaryColor, buildChartData, computeStats } from "../../helpers/dashboardHelpers";
import { SkeletonBanner, SkeletonKpiCard, Skeleton } from "../../components/ui/Skeleton";
import { MyAttendance } from "../../models/attendance/Attendance";
import { Student } from "../../models/students/Student";
import { Subject } from "../../models/subjects/Subject";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

export default function StudentDashboard() {
  const [attendances, setAttendances]         = useState<MyAttendance[]>([]);
  const [totalSessions, setTotalSessions]     = useState(0);
  const [profile, setProfile]                 = useState<Student | null>(null);
  const [subjectId, setSubjectId]             = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [loading, setLoading]                 = useState(false);
  const [profileLoading, setProfileLoading]   = useState(true);

  useEffect(() => { studentService.getMe().then(r => setProfile(r.data)).finally(() => setProfileLoading(false)); }, []);

  useEffect(() => {
    if (!subjectId) return;
    const load = async () => {
      setLoading(true);
      try {
        const r = await attendanceService.getMy(subjectId);
        setAttendances(r.data.attendances);
        setTotalSessions(r.data.totalSessions);
      } catch {
        setAttendances([]);
        setTotalSessions(0);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [subjectId]);

  const { attended, pct, missing, absenceThreshold, remainingAbsences, meetsRequirement, streak } = computeStats(attendances, totalSessions, selectedSubject);
  const p700 = getPrimaryColor(700);
  const { doughnut: doughnutData, bar: barData } = buildChartData(attendances, totalSessions, p700);

  const statCards = [
    { label: "Stopa prisustva", value: `${pct}%`, sub: `${attended}/${totalSessions} termina`, color: "text-primary-700" },
    { label: "Prisutan",        value: attended,   sub: "termina",     color: "text-emerald-600" },
    { label: "Izostao",         value: missing,    sub: "termina",     color: "text-red-500"     },
    { label: "Streak",          value: streak,     sub: "uzastopnih",  color: "text-amber-600"   },
  ];

  return (
    <Layout>
      <div className="space-y-5">
        {profileLoading ? (
          <SkeletonBanner />
        ) : !profileLoading && profile && (
          <div className="rounded-2xl p-5 shadow-sm text-white overflow-hidden relative" style={{ background: "linear-gradient(135deg, var(--color-primary-800) 0%, var(--color-primary-600) 100%)", animation: "var(--animate-blur-in)" }}>
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full opacity-10 bg-white" />
            <div className="absolute -right-2 -bottom-10 w-24 h-24 rounded-full opacity-10 bg-white" />
            <p className="text-primary-200 text-xs uppercase tracking-wider mb-1">Dobrodošli</p>
            <h2 className="text-xl font-bold" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>{profile.firstName} {profile.lastName}</h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-primary-200" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "160ms" }}>
              <span>Smer: <span className="text-white font-medium">{profile.smer}</span></span>
              <span>Indeks: <span className="text-white font-medium">{profile.indexNumber}</span></span>
              <span>Upis: <span className="text-white font-medium">{profile.enrollmentYear}</span></span>
            </div>
          </div>
        )}

        <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Predmet</label>
          <SubjectSelector value={subjectId} onChange={setSubjectId} onSubjectChange={setSelectedSubject} role="student" className="w-full sm:w-80" />
        </div>

        {loading && (
          <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map(i => <SkeletonKpiCard key={i} delay={i * 80} />)}
            </div>
            <div className="card flex flex-col sm:flex-row gap-6 items-center py-8">
              <Skeleton className="h-32 w-32 rounded-full shrink-0" />
              <div className="flex-1 space-y-2 w-full">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-64" />
                <Skeleton className="h-3 w-40" />
              </div>
            </div>
            <div className="card">
              <Skeleton className="h-4 w-32 mb-4" />
              <div className="flex items-end gap-1.5 h-32">
                {[50,70,40,85,60,75,45,90,55,65].map((h,i) => (
                  <div key={i} className="skeleton flex-1 rounded-t" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        {!loading && subjectId && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {statCards.map((k, i) => (
                <div key={k.label} className="card text-center py-4 card-hover" style={{ animation: "var(--animate-count-up)", animationDelay: `${i * 80}ms` }}>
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
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full"><Icon.Check size={12} />Uslov ispunjen</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full"><Icon.Alert size={12} />{remainingAbsences > 0 ? `Još ${remainingAbsences} dozvoljenih izost.` : "Prekoračen prag!"}</span>
                      )}
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                      <div className="h-3 rounded-full" style={{ width: `${pct}%`, backgroundColor: meetsRequirement ? "var(--color-primary-700)" : missing > absenceThreshold + 2 ? "#ef4444" : "#f59e0b", transition: "width 1.2s ease" }} />
                    </div>
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>0 izost.</span><span className="text-amber-600 font-medium">{absenceThreshold} izost. (prag)</span><span>{totalSessions} izost.</span>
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
                  <div className="w-full overflow-x-auto">
                    <div style={{ minWidth: `${Math.max(totalSessions * 36, 200)}px`, minHeight: "160px" }}>
                      <Bar data={barData} options={{ responsive: true, maintainAspectRatio: true, plugins: { legend: { display: false } }, scales: { y: { display: false, min: 0, max: 1 }, x: { grid: { display: false }, ticks: { font: { size: 11 } } } } }} />
                    </div>
                  </div>
                </div>
                <div className="card flex flex-col items-center" style={{ animation: "var(--animate-slide-in-right)", animationDelay: "400ms" }}>
                  <h3 className="text-sm font-semibold text-gray-700 mb-1 self-start">Prisutan vs. Izostao</h3>
                  <p className="text-xs text-gray-400 mb-4 self-start">Ukupno {totalSessions} termina</p>
                  <div className="w-full flex justify-center">
                    <div className="w-40 h-40 sm:w-44 sm:h-44">
                      <Doughnut data={doughnutData} options={{ responsive: true, maintainAspectRatio: true, plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 12 } } } }, cutout: "65%" }} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {totalSessions > 0 && (
              <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "500ms" }}>
                <AttendanceHeatmap attendances={attendances} totalSessions={totalSessions} />
              </div>
            )}

            <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "560ms" }}>
              <h3 className="text-sm font-semibold text-gray-700 mb-4">
                Evidentirani termini
                {attended > 0 && <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{attended}</span>}
              </h3>
              {attendances.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">Nemate evidentiranih prisustva.</p>
              ) : (
                <div className="divide-y divide-gray-500/30">
                  {[...attendances].sort((a, b) => b.session.sessionNumber - a.session.sessionNumber).map((a, i) => (
                    <div key={a.id} className="flex items-center justify-between py-2.5 transition-colors hover:bg-gray-50 px-1" style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${i * 30}ms` }}>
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

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/layout/UILayout";
import { EmptyState } from "../../components/shared/EmptyState";
import { useWeeklyReport, useMonthlyReport } from "../../hooks/reports/useReportQueries";
import { useStudents } from "../../hooks/students/useStudentQueries";
import { useMySubjects, useInactiveSubjects } from "../../hooks/subjects/useSubjectQueries";
import { useAssistantProfile } from "../../hooks/profile/useProfileQueries";
import { useAuth } from "../../hooks/useAuth";
import { AtRiskCard } from "../../components/dashboard/card/AtRiskCard";
import { SystemStatusCard } from "../../components/dashboard/card/SystemStatusCard";
import { AttendanceChart } from "../../components/dashboard/charts/AttendanceChart";
import { DashKpi } from "../../components/dashboard/kpi/DashKpi";
import { MaintenancePanel } from "../../components/dashboard/maintenance/MaintenancePanel";
import { Users, Book, Alert, Activity, Info, Calendar, QrCode, FileText, Plus, Clock, BarChart } from "../../components/icons";
import { UpdateCheckPage } from "../../components/shared/settings/UpdateSection";
import type { AtRiskStudent } from "../../types/StatsRow";
import { DashboardSkeleton } from "../../components/ui/skeleton/DashboardSkeleton";

function pad(n: number) { return String(n).padStart(2, "0"); }

const DAY_SR = ["Nedelja","Ponedeljak","Utorak","Sreda","Četvrtak","Petak","Subota"];

function formatDateSr(d: Date) {
  return `${DAY_SR[d.getDay()].toUpperCase()} · ${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}`;
}

function greeting(d: Date) {
  const h = d.getHours();
  if (h >= 6 && h < 12) return "Dobro jutro";
  if (h >= 12 && h < 20) return "Dobar dan";
  return "Dobro veče";
}

export default function AssistantDashboard() {
  const { user } = useAuth();
  const { data: weeklyReport, isLoading: loadingWeekly } = useWeeklyReport();
  const { data: monthlyReport, isLoading: loadingMonthly } = useMonthlyReport();
  const { data: studentsPage, isLoading: loadingStudents } = useStudents(1, 1);
  const { data: activeSubjects, isLoading: loadingSubjects } = useMySubjects();
  const { data: inactiveSubjects } = useInactiveSubjects();
  const { data: profile } = useAssistantProfile();

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const isLoading = loadingWeekly || loadingMonthly || loadingStudents || loadingSubjects;
  if (isLoading) return <DashboardSkeleton />;

  const totalStudents = studentsPage?.total ?? null;
  const activeSubjCount = activeSubjects?.length ?? null;
  const inactiveSubjCount = inactiveSubjects?.length ?? 0;
  const weeklyReports = weeklyReport?.reports ?? [];
  const monthlyReports = monthlyReport?.reports ?? [];
  const weeklyTotalSessions = weeklyReports.reduce((s, r) => s + r.totalSessions, 0);
  const weeklyAvg = weeklyReports.length ? Math.round(weeklyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / weeklyReports.length) : null;
  const monthlyAvg = monthlyReports.length ? Math.round(monthlyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / monthlyReports.length) : null;

  const uniqueAtRisk: AtRiskStudent[] = monthlyReports.flatMap((r) =>
    r.studentsAtRisk.map((s) => ({ ...s, subjectName: r.subjectName, subjectCode: r.subjectCode, threshold: r.absenceThreshold }))
  ).filter((s, i, arr) => arr.findIndex((x) => x.studentId === s.studentId) === i);

  const subjectOptions = monthlyReports.map((r) => ({ id: r.subjectId, name: r.subjectName }));
  const subjectsSorted = [...weeklyReports].sort((a, b) => b.avgAttendancePct - a.avgAttendancePct);
  const totalEnrolled = weeklyReports.reduce((s, r) => s + r.enrolledCount, 0);

  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const quickActions = [
    { label: "Nova sesija", to: "/assistant/sessions", icon: <Plus size={16} />, meta: `${weeklyTotalSessions} termina ove nedelje` },
    { label: "QR prisustvo", to: "/assistant/qr", icon: <QrCode size={16} />, meta: "Pokrenite skeniranje" },
    { label: "Bodovne tabele", to: "/assistant/score-sheets", icon: <FileText size={16} />, meta: "Unos i verzije poena" },
    { label: "Kalendar", to: "/assistant/calendar", icon: <Calendar size={16} />, meta: "Pregled termina" },
  ];

  return (
    <Layout wide>
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>

        {/* ── Banner row ─────────────────────────────────────────── */}
        <div className="border-b-0! border-t-2 border-primary-300" style={{
          borderBottom: "1px solid var(--color-border)",
          padding: "clamp(16px, 2vw, 24px)",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
          background: "var(--color-ink-200)",
          marginBottom: 0,
        }}>
          <div>
            <div className="kicker" style={{ color: "var(--color-primary-300)" }}>
              {formatDateSr(now)} · {timeStr.split(":").slice(0,2).join(":")}
            </div>
            <h1 style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(28px, 4vw, 42px)",
              fontWeight: 700,
              letterSpacing: 0,
              margin: "6px 0 2px",
              color: "var(--color-txt-1)",
            }}>
              {greeting(now)},{" "}
              <span style={{ color: "var(--color-primary-300)" }}>
                {profile?.firstName ?? user?.firstName ?? "asistent"}
              </span>.
            </h1>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-3)", marginTop: 2 }}>
              {activeSubjCount ?? "—"} aktivnih predmeta · {weeklyTotalSessions} termina sedmično
            </div>
          </div>

          {/* Inline stat strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))", minWidth: "min(100%, 420px)" }}>
            {[
              ["STUDENTI", String(totalStudents ?? "—")],
              ["PRISUSTVO", weeklyAvg !== null ? `${weeklyAvg}%` : "—"],
              ["U RIZIKU", String(uniqueAtRisk.length)],
              ["VREME", <span key="t" className="hidden sm:inline" style={{ fontFamily: "var(--font-mono)" }}>{timeStr}</span>],
            ].map(([k, v], i) => (
              <div key={i} style={{
                padding: "6px 20px",
                borderLeft: "1px solid var(--color-border)",
                minWidth: 90,
              }}>
                <div className="kicker" style={{ color: "var(--color-txt-4)" }}>{k}</div>
                <div style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 22,
                  fontWeight: 700,
                  letterSpacing: 0,
                  marginTop: 3,
                  color: k === "U RIZIKU" && uniqueAtRisk.length > 0 ? "var(--color-warn)" : "var(--color-txt-1)",
                }}>{v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Main content ───────────────────────────────────────── */}
        <div className="py-8 px-2 lg:px-0" style={{  display: "flex", flexDirection: "column", gap: 24 }}>

          <section>
            <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 10, fontSize: 11 }}>00 · OPERATIVNE PREČICE</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 1, background: "var(--color-border)" }}>
              {quickActions.map((action, i) => (
                <Link
                  key={action.to}
                  to={action.to}
                  style={{
                    background: "var(--color-ink-200)",
                    color: "var(--color-txt-1)",
                    textDecoration: "none",
                    padding: "14px 16px",
                    display: "grid",
                    gridTemplateColumns: "32px minmax(0, 1fr)",
                    alignItems: "center",
                    gap: 12,
                    borderLeft: i === 0 ? "3px solid var(--color-signal-400)" : "3px solid transparent",
                  }}
                >
                  <span style={{
                    width: 32,
                    height: 32,
                    display: "grid",
                    placeItems: "center",
                    color: "var(--color-primary-300)",
                    background: "var(--color-ink-300)",
                    border: "1px solid var(--color-border-hi)",
                  }}>
                    {action.icon}
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 13, fontWeight: 700, color: "var(--color-txt-1)" }}>{action.label}</span>
                    <span style={{ display: "block", marginTop: 2, fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{action.meta}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* 01 · KPI row */}
          <section>
            <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 10, fontSize: 11 }}>01 · KLJUČNI POKAZATELJI</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 1, background: "var(--color-border)" }}>
              <DashKpi
                label="Registrovanih studenata"
                value={String(totalStudents ?? "—")}
                sub={totalEnrolled > 0 ? `${totalEnrolled} upisano aktivno` : undefined}
                color="text-primary-300"
                icon={<Users size={18} />}
                delay={0}
              />
              <DashKpi
                label="Aktivnih predmeta"
                value={String(activeSubjCount ?? "—")}
                sub={inactiveSubjCount > 0 ? `${inactiveSubjCount} neaktivnih` : "svi aktivni"}
                color="text-primary-300"
                icon={<Book size={18} />}
                delay={60}
              />
              <DashKpi
                label="Prosečno prisustvo (sed.)"
                value={weeklyAvg !== null ? `${weeklyAvg}%` : "—"}
                sub={weeklyTotalSessions > 0 ? `${weeklyTotalSessions} termina` : undefined}
                color={weeklyAvg !== null ? (weeklyAvg >= 80 ? "text-good" : weeklyAvg >= 65 ? "text-warn" : "text-warn") : "text-txt-3"}
                icon={<Activity size={18} />}
                delay={120}
              />
              <DashKpi
                label="Studenti u riziku"
                value={String(uniqueAtRisk.length)}
                sub={monthlyAvg !== null ? `${monthlyAvg}% mesečni prosek` : undefined}
                color={uniqueAtRisk.length === 0 ? "text-good" : "text-warn"}
                icon={<Alert size={18} />}
                delay={180}
              />
              <DashKpi
                label="Termina ove nedelje"
                value={String(weeklyTotalSessions)}
                sub={activeSubjCount !== null ? `${activeSubjCount} aktivnih predmeta` : undefined}
                color="text-primary-300"
                icon={<Clock size={18} />}
                delay={240}
              />
              <DashKpi
                label="Mesečni prosek prisustva"
                value={monthlyAvg !== null ? `${monthlyAvg}%` : "—"}
                sub={monthlyReports.length > 0 ? `${monthlyReports.length} predmeta` : undefined}
                color={monthlyAvg !== null ? (monthlyAvg >= 80 ? "text-good" : "text-warn") : "text-txt-3"}
                icon={<BarChart size={18} />}
                delay={300}
              />
            </div>
          </section>

          {/* 02 · Chart + subjects */}
          <section>
            <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 10, fontSize: 11 }}>02 · PRISUSTVO I PREDMETI</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: 1, background: "var(--color-border)" }}>
              <AttendanceChart reports={weeklyReports} />

              {/* Subject attendance table */}
              <div style={{
                background: "var(--color-ink-200)",
                display: "flex",
                flexDirection: "column",
              }}>
                <div style={{ borderBottom: "1px solid var(--color-border)", padding: "14px 18px" }}>
                  <div className="kicker" style={{ color: "var(--color-primary-300)" }}>PREDMETI PO PRISUSTVU</div>
                  <div style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 600, letterSpacing: 0, marginTop: 4 }}>
                    Sedmični izveštaj
                  </div>
                </div>
                {subjectsSorted.length === 0 ? (
                  <div style={{ padding: 18 }}>
                    <EmptyState icon={<Info size={24} />} message="Nema podataka o predmetima za ovaj period" />
                  </div>
                ) : (
                  <div style={{ flex: 1, overflow: "auto" }}>
                    {/* Header */}
                    <div style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 60px 60px",
                      borderBottom: "1px solid var(--color-border)",
                    }}>
                      {["PREDMET","TERMINA","PROSEK"].map((h, i) => (
                        <div key={i} className="kicker" style={{
                          padding: "8px 12px",
                          color: "var(--color-txt-4)",
                          borderLeft: i > 0 ? "1px solid var(--color-border)" : "none",
                          textAlign: i > 0 ? "center" : "left",
                        }}>{h}</div>
                      ))}
                    </div>
                    {subjectsSorted.map((s, idx) => {
                      const p = Math.round(s.avgAttendancePct);
                      const pColor = p >= 85 ? "var(--color-signal-400)" : p >= 70 ? "var(--color-primary-300)" : "var(--color-warn)";
                      return (
                        <div
                          key={s.subjectId}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 60px 60px",
                            borderBottom: "1px solid var(--color-border)",
                            background: idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)",
                          }}
                        >
                          <div style={{ padding: "10px 12px" }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--color-txt-1)" }}>{s.subjectName}</div>
                            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)", marginTop: 2 }}>
                              {s.enrolledCount} upisanih
                            </div>
                            <div style={{ height: 2, background: "var(--color-ink-400)", marginTop: 6, position: "relative" }}>
                              <div style={{ position: "absolute", inset: 0, width: `${p}%`, background: pColor, transition: "width 0.4s ease" }} />
                            </div>
                          </div>
                          <div style={{ borderLeft: "1px solid var(--color-border)", padding: "10px 0", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--color-txt-2)" }}>{s.totalSessions}</span>
                          </div>
                          <div style={{ borderLeft: "1px solid var(--color-border)", padding: "10px 0", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: pColor }}>{p}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 03 · At-risk + System status */}
          <section>
            <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 10, fontSize: 11 }}>03 · STUDENTI I SISTEM</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: 1, background: "var(--color-border)" }}>
              <AtRiskCard students={uniqueAtRisk} monthlyAvg={monthlyAvg} subjectOptions={subjectOptions} />
              <SystemStatusCard />
            </div>
          </section>

          {/* 04 · Monthly overview + Maintenance + Updates */}
          <section>
            <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 10, fontSize: 11 }}>04 · MESEČNI PREGLED</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 1, background: "var(--color-border)" }}>

              {/* Monthly subject table */}
              <div style={{ background: "var(--color-ink-200)", display: "flex", flexDirection: "column" }}>
                <div style={{ borderBottom: "1px solid var(--color-border)", padding: "14px 18px" }}>
                  <div className="kicker" style={{ color: "var(--color-primary-300)" }}>MESEČNI PREGLED PREDMETA</div>
                  <div style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 600, letterSpacing: 0, marginTop: 4 }}>
                    Prisustvo po predmetima
                  </div>
                </div>
                {monthlyReports.length === 0 ? (
                  <div style={{ padding: 18 }}>
                    <EmptyState message="Nema mesečnih podataka." />
                  </div>
                ) : (
                  <div style={{ flex: 1 }}>
                    {/* Header */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 56px", borderBottom: "1px solid var(--color-border)" }}>
                      {["PREDMET", "PROSEK"].map((h, i) => (
                        <div key={i} className="kicker" style={{
                          padding: "8px 12px",
                          color: "var(--color-txt-4)",
                          borderLeft: i > 0 ? "1px solid var(--color-border)" : "none",
                          textAlign: i > 0 ? "center" : "left",
                        }}>{h}</div>
                      ))}
                    </div>
                    {monthlyReports.map((r, idx) => {
                      const p = Math.round(r.avgAttendancePct);
                      const pColor = p >= 85 ? "var(--color-signal-400)" : p >= 70 ? "var(--color-primary-300)" : "var(--color-warn)";
                      return (
                        <div
                          key={r.subjectId}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 56px",
                            borderBottom: "1px solid var(--color-border)",
                            background: idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)",
                          }}
                        >
                          <div style={{ padding: "10px 12px" }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--color-txt-1)" }}>{r.subjectName}</div>
                            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)", marginTop: 2 }}>
                              {r.subjectCode}
                              {r.studentsAtRisk.length > 0 && (
                                <span style={{ color: "var(--color-warn)", marginLeft: 8 }}>
                                  {r.studentsAtRisk.length} u riziku
                                </span>
                              )}
                            </div>
                            <div style={{ height: 2, background: "var(--color-ink-400)", marginTop: 6, position: "relative" }}>
                              <div style={{ position: "absolute", inset: 0, width: `${p}%`, background: pColor }} />
                            </div>
                          </div>
                          <div style={{ borderLeft: "1px solid var(--color-border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: pColor }}>{p}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {user && <MaintenancePanel userId={user.sub ?? 0} />}
              <UpdateCheckPage />
            </div>
          </section>

        </div>
      </div>
    </Layout>
  );
}

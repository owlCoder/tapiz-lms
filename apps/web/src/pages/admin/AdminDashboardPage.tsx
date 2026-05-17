import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Layout from "../../shared/components/layout/UILayout";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; isActive: boolean | null; }
interface PageResult { total: number; }

const SECTIONS = [
  { label: "Univerziteti", to: "/super-admin/universities", desc: "Upravljanje licencama", accent: "var(--color-primary-300)" },
  { label: "Fakulteti",    to: "/super-admin/faculties",   desc: "Plan po fakultetu",   accent: "var(--color-primary-300)" },
  { label: "Departmani",   to: "/super-admin/departments", desc: "Hijerarhija",          accent: "var(--color-primary-300)" },
  { label: "Asistenti",    to: "/super-admin/assistants",  desc: "Plan i institucija",   accent: "var(--color-signal-400)" },
  { label: "Studenti",     to: "/super-admin/students",    desc: "Aktivacija i fakultet", accent: "var(--color-signal-400)" },
  { label: "Menadžeri",    to: "/super-admin/managers",    desc: "Faculty manageri",     accent: "var(--color-signal-400)" },
];

function KpiCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", padding: "18px 20px" }}>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 8 }}>{label}</div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, color: "var(--color-txt-1)", lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuth();

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: assistantsPage } = useQuery<PageResult>({
    queryKey: ["admin", "assistants", 1, ""],
    queryFn: () => adminService.getAssistants(1, 1, "").then((r) => r.data),
  });

  const { data: studentsPage } = useQuery<PageResult>({
    queryKey: ["admin", "students", 1, ""],
    queryFn: () => adminService.getStudents(1, 1, "").then((r) => r.data),
  });

  const { data: managers = [] } = useQuery<unknown[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });

  const activeUnivs = universities.filter((u) => u.isActive !== false).length;

  return (
    <Layout wide>
      <div className="flex flex-col gap-0">

        {/* Hero */}
        <div style={{ background: "var(--color-ink-200)", borderBottom: "1px solid var(--color-border)", padding: "32px 28px 24px" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--color-primary-300)", marginBottom: 6 }}>
            SUPER ADMIN · TAPIZ LMS
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 800, color: "var(--color-txt-1)", margin: 0 }}>
            Dobrodošao, {user?.firstName} {user?.lastName}.
          </h1>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-4)", marginTop: 6 }}>
            Upravljate celim sistemom · puni pristup svim modulima
          </p>
        </div>

        <div className="py-7 px-6 flex flex-col gap-7">

          {/* KPI */}
          <section>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 12 }}>
              <span style={{ color: "var(--color-primary-300)", marginRight: 8 }}>01</span> SISTEM U BROJEVIMA
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4" style={{ border: "1px solid var(--color-border)", gap: 1, background: "var(--color-border)" }}>
              <KpiCard label="Univerziteta" value={String(universities.length)} sub={activeUnivs > 0 ? `${activeUnivs} aktivnih` : undefined} />
              <KpiCard label="Asistenata" value={assistantsPage?.total != null ? String(assistantsPage.total) : "—"} sub="registrovanih" />
              <KpiCard label="Studenata" value={studentsPage?.total != null ? String(studentsPage.total) : "—"} sub="registrovanih" />
              <KpiCard label="Menadžera" value={String(managers.length)} sub="faculty manageri" />
            </div>
          </section>

          {/* Quick nav */}
          <section>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 12 }}>
              <span style={{ color: "var(--color-primary-300)", marginRight: 8 }}>02</span> MODULI
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" style={{ border: "1px solid var(--color-border)", gap: 1, background: "var(--color-border)" }}>
              {SECTIONS.map(({ label, to, desc, accent }) => (
                <Link key={to} to={to} className="group no-underline"
                  style={{ background: "var(--color-ink-200)", padding: "18px 20px", display: "flex", alignItems: "center", gap: 14, position: "relative", transition: "background 0.15s" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--color-ink-300)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "var(--color-ink-200)")}>
                  <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: accent, opacity: 0, transition: "opacity 0.15s" }}
                    className="group-hover:opacity-100" />
                  <span style={{ flex: 1 }}>
                    <span style={{ display: "block", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--color-txt-1)" }}>{label}</span>
                    <span style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 3, letterSpacing: "0.06em", textTransform: "uppercase" }}>{desc}</span>
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--color-txt-4)", flexShrink: 0 }}>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              ))}
            </div>
          </section>

        </div>
      </div>
    </Layout>
  );
}

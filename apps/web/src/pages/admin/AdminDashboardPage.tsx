import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { adminService } from "../../features/admin/services/adminService";
import { Layers, Book, Table, Users, ActivityMenu, Clipboard } from "../../shared/components/icons";

interface University { id: number; name: string; isActive: boolean | null; }
interface PageResult { total: number; }

const DAY_SR = ["NED", "PON", "UTO", "SRE", "CET", "PET", "SUB"];
function pad(n: number) { return String(n).padStart(2, "0"); }
function greeting(h: number) {
  if (h >= 6 && h < 12) return "Dobro jutro";
  if (h >= 12 && h < 20) return "Dobar dan";
  return "Dobro veče";
}

const SECTIONS = [
  { label: "Univerziteti", to: "/super-admin/universities", desc: "Upravljanje univerzitetima", icon: <Layers size={18} />, accent: "bg-primary-300" },
  { label: "Fakulteti",    to: "/super-admin/faculties",   desc: "Upravljanje fakultetima",  icon: <Book size={18} />,    accent: "bg-primary-300" },
  { label: "Departmani",  to: "/super-admin/departments",  desc: "Upravljanje departmanima i katedrama",         icon: <Table size={18} />,   accent: "bg-primary-300" },
  { label: "Asistenti",   to: "/super-admin/assistants",   desc: "Upravljanje nastavnim osobljem",  icon: <Users size={18} />,   accent: "bg-signal-400" },
  { label: "Studenti",    to: "/super-admin/students",     desc: "Upravljanje studentima", icon: <ActivityMenu size={18} />, accent: "bg-signal-400" },
  { label: "Menadžeri",   to: "/super-admin/managers",     desc: "Odgovorna lica za fakultet",    icon: <Clipboard size={18} />, accent: "bg-signal-400" },
];

function KpiCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-ink-200 p-4.5 flex flex-col gap-1.5">
      <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
      <div className="font-display font-bold text-[28px] leading-none text-txt-1">{value}</div>
      {sub && <div className="font-mono text-[10px] text-txt-4">{sub}</div>}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: universities = [], isLoading: loadingUnivs } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: assistantsPage, isLoading: loadingAssistants } = useQuery<PageResult>({
    queryKey: ["admin", "assistants", 1, ""],
    queryFn: () => adminService.getAssistants(1, 1, "").then((r) => r.data),
  });

  const { data: studentsPage, isLoading: loadingStudents } = useQuery<PageResult>({
    queryKey: ["admin", "students", 1, ""],
    queryFn: () => adminService.getStudents(1, 1, "").then((r) => r.data),
  });

  const { data: managers = [], isLoading: loadingManagers } = useQuery<unknown[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });

  const isLoading = loadingUnivs || loadingAssistants || loadingStudents || loadingManagers;

  const dayName = DAY_SR[now.getDay()];
  const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
  const activeUnivs = universities.filter((u) => u.isActive !== false).length;

  const pillData = [
    { label: "Univerziteta", value: String(universities.length) },
    { label: "Asistenata",   value: assistantsPage?.total != null ? String(assistantsPage.total) : "—" },
    { label: "Studenata",    value: studentsPage?.total != null ? String(studentsPage.total) : "—" },
    { label: "Menadzera",    value: String(managers.length) },
  ];

  return (
    <Layout wide>
      <div className="flex flex-col gap-0">

        {/* Hero — matches DashboardHero pattern */}
        <section className="grid gap-7 pb-7 pt-2 border-b border-border grid-cols-1 lg:grid-cols-2">
          <div>
            <div className="font-mono text-[10.5px] tracking-[.18em] uppercase text-txt-3 flex items-center gap-3 mb-3.5">
              <span className="w-2 h-2 bg-primary-300 shrink-0" />
              <span>{dayName} · {dateStr} · {pad(now.getHours())}:{pad(now.getMinutes())}</span>
            </div>
            <h1 className="font-display font-semibold leading-[1.02] tracking-tight" style={{ fontSize: "clamp(32px, 5vw, 52px)" }}>
              {greeting(now.getHours())},{" "}
              <span className="text-primary-300 relative inline-block px-0.5 isolate">
                {user?.firstName ?? "Admin"}
                <span className="absolute left-0 right-0 -bottom-1 h-1.5 bg-signal-400 -z-10" />
              </span>
              <span className="text-signal-400">.</span>
            </h1>
            <div className="flex gap-5 flex-wrap font-mono text-sm text-txt-2 tracking-[.02em] mt-3.5">
              <span className="font-mono text-[10.5px] tracking-[.12em] uppercase text-primary-300">SUPER ADMIN · TAPIZ LMS</span>
            </div>
            <p className="font-mono text-[11px] text-txt-4 mt-2">
              Upravljate informacionim sistemom · Korekcija i pregled podataka
            </p>
          </div>

          {/* Pill stats */}
          <div className="border border-border bg-ink-200 self-end flex">
            {pillData.map(({ label, value }, i) => (
              <div key={i} className="p-3.5 px-4 border-r border-border last:border-r-0 flex-1 flex flex-col">
                <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
                {isLoading
                  ? <Skeleton className="h-6 w-10 mt-1.5" />
                  : <div className="font-display font-semibold text-[22px] mt-1.5 leading-none text-txt-1">{value}</div>}
              </div>
            ))}
          </div>
        </section>

        <div className="py-7 flex flex-col gap-7">

          {/* KPI section */}
          <section>
            <SectionHeader num="01" title="SISTEM U BROJEVIMA" />
            <div className="grid grid-cols-2 lg:grid-cols-4 border border-border bg-border gap-px">
              {isLoading ? (
                <>
                  {["Univerziteta", "Asistenata", "Studenata", "Menadžera"].map((label) => (
                    <div key={label} className="bg-ink-200 p-4.5 flex flex-col gap-1.5">
                      <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
                      <Skeleton className="h-8 w-16 mt-1" />
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <KpiCard label="Univerziteta" value={String(universities.length)} sub={activeUnivs > 0 ? `${activeUnivs} aktivnih` : undefined} />
                  <KpiCard label="Asistenata" value={assistantsPage?.total != null ? String(assistantsPage.total) : "—"} sub="registrovanih" />
                  <KpiCard label="Studenata" value={studentsPage?.total != null ? String(studentsPage.total) : "—"} sub="registrovanih" />
                  <KpiCard label="Menadžera" value={String(managers.length)} sub="faculty manageri" />
                </>
              )}
            </div>
          </section>

          {/* Module quick nav */}
          <section>
            <SectionHeader num="02" title="MODULI" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-border bg-border gap-px">
              {SECTIONS.map(({ label, to, desc, icon, accent }) => (
                <Link
                  key={to}
                  to={to}
                  className="group flex items-center gap-3.5 p-[18px_20px] bg-ink-200 relative hover:bg-ink-300 transition-colors no-underline"
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-0.75 ${accent} opacity-0 group-hover:opacity-100 transition-opacity`} />
                  <span className="w-9 h-9 bg-ink-300 border border-border-hi flex items-center justify-center text-primary-300 shrink-0">
                    {icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-semibold text-sm text-txt-1">{label}</span>
                    <span className="block mt-0.5 font-mono text-[10.5px] tracking-[.06em] uppercase text-txt-3 truncate">{desc}</span>
                  </span>
                  <span className="ml-auto text-txt-4 group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </Link>
              ))}
            </div>
          </section>

        </div>
      </div>
    </Layout>
  );
}

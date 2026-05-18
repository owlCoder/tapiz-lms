import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../../shared/components/icons";

/* ─── Types ──────────────────────────────────────────────── */
type ServiceStatus = "operational" | "degraded" | "outage";
type IncidentStatus = "investigating" | "identified" | "monitoring" | "resolved";
type IncidentSeverity = "minor" | "major" | "critical";

interface Service {
  name: string;
  status: ServiceStatus;
  latency: number | null;
}

interface IncidentUpdate {
  time: string;
  message: string;
}

interface Incident {
  id: string;
  date: string;
  resolvedAt: string | null;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  updates: IncidentUpdate[];
}

interface StatusData {
  updated_at: string;
  services: Service[];
  incidents: Incident[];
}

/* ─── Helpers ────────────────────────────────────────────── */
const STATUS_MAP: Record<ServiceStatus, { label: string; color: string; bg: string }> = {
  operational: { label: "Radi normalno", color: "#1D9E75", bg: "rgba(29,158,117,0.12)" },
  degraded:    { label: "Degradovano",   color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
  outage:      { label: "Nedostupno",    color: "#D4537E", bg: "rgba(212,83,126,0.12)" },
};

const INCIDENT_STATUS_MAP: Record<IncidentStatus, { label: string; color: string; bg: string }> = {
  investigating: { label: "Istraživanje", color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
  identified:    { label: "Identifikovan",color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
  monitoring:    { label: "Praćenje",     color: "#378ADD", bg: "rgba(55,138,221,0.12)" },
  resolved:      { label: "Rešeno",       color: "#1D9E75", bg: "rgba(29,158,117,0.10)" },
};

const SEVERITY_COLOR: Record<IncidentSeverity, string> = {
  minor:    "#BA7517",
  major:    "#D4537E",
  critical: "#D4537E",
};

function formatLatency(ms: number | null): string {
  if (ms === null) return "—";
  return `${ms}ms`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("sr-Latn-RS", { year: "numeric", month: "long", day: "numeric" });
}

function formatUpdatedAt(iso: string) {
  return new Date(iso).toLocaleString("sr-Latn-RS", { dateStyle: "long", timeStyle: "short" });
}

/* ─── Components ─────────────────────────────────────────── */
function StatusBadge({ status }: { status: ServiceStatus | IncidentStatus }) {
  const s = STATUS_MAP[status as ServiceStatus] ?? INCIDENT_STATUS_MAP[status as IncidentStatus];
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold font-mono whitespace-nowrap"
      style={{ color: s.color, background: s.bg, border: `1px solid ${s.color}30` }}>
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: s.color }} />
      {s.label}
    </span>
  );
}

function SeverityDot({ severity }: { severity: IncidentSeverity }) {
  return <span className="w-2 h-2 rounded-full shrink-0 mt-0.5" style={{ background: SEVERITY_COLOR[severity] }} />;
}

function SkeletonRow() {
  return (
    <div className="flex items-center justify-between px-5 py-4 animate-pulse" style={{ background: "var(--color-ink-200)", borderBottom: "1px solid var(--color-border)" }}>
      <div className="h-3 w-40 rounded" style={{ background: "var(--color-ink-400)" }} />
      <div className="flex items-center gap-4">
        <div className="h-3 w-12 rounded" style={{ background: "var(--color-ink-400)" }} />
        <div className="h-5 w-24 rounded" style={{ background: "var(--color-ink-400)" }} />
      </div>
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────── */
export default function StatusPage() {
  const [data, setData] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL ?? "";
    fetch(`${apiBase}/api/status`)
      .then(r => {
        if (!r.ok) throw new Error("status error");
        return r.json() as Promise<StatusData>;
      })
      .then(d => { setData(d); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, []);

  const allOperational = data?.services.every(s => s.status === "operational") ?? false;
  const activeIncidents = data?.incidents.filter(i => i.status !== "resolved") ?? [];
  const pastIncidents   = data?.incidents.filter(i => i.status === "resolved") ?? [];

  return (
    <div className="min-h-screen" style={{ background: "var(--color-ink-100)" }}>

      {/* Nav */}
      <header className="border-b sticky top-0 z-10" style={{ borderColor: "var(--color-border)", background: "var(--color-ink-200)", backdropFilter: "blur(8px)" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <LogoMark size={24} className="bg-primary-900 text-white shrink-0" />
            <span className="font-display font-bold text-sm truncate" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
            <span className="text-[10px] font-mono shrink-0" style={{ color: "var(--color-txt-4)" }}>/status</span>
          </Link>
          <Link to="/" className="text-sm transition-colors hover:text-primary-300 shrink-0 ml-4" style={{ color: "var(--color-txt-3)" }}>← Nazad</Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

        {/* Overall status banner */}
        {loading ? (
          <div className="mb-10 p-5 sm:p-6 animate-pulse" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", height: 80 }} />
        ) : error ? (
          <div className="mb-10 p-5 sm:p-6" style={{ background: "rgba(212,83,126,0.06)", border: "1px solid rgba(212,83,126,0.25)" }}>
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full shrink-0" style={{ background: "#D4537E" }} />
              <span className="font-display font-bold text-lg sm:text-xl" style={{ color: "var(--color-txt-1)" }}>Podaci o statusu nisu dostupni.</span>
            </div>
            <p className="text-sm font-mono ml-6 mt-1" style={{ color: "var(--color-txt-4)" }}>Proverite vezu ili pokušajte ponovo.</p>
          </div>
        ) : (
          <div className="mb-10 p-5 sm:p-6 relative overflow-hidden"
            style={{ background: allOperational ? "rgba(29,158,117,0.06)" : "rgba(186,117,23,0.06)", border: `1px solid ${allOperational ? "rgba(29,158,117,0.25)" : "rgba(186,117,23,0.25)"}` }}>
            <div className="h-px absolute top-0 left-0 right-0"
              style={{ background: `linear-gradient(90deg, transparent, ${allOperational ? "#1D9E75" : "#BA7517"}, transparent)` }} />
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <span className="w-3 h-3 rounded-full animate-pulse shrink-0" style={{ background: allOperational ? "#1D9E75" : "#BA7517" }} />
              <span className="font-display font-bold text-lg sm:text-xl" style={{ color: "var(--color-txt-1)" }}>
                {allOperational ? "Svi sistemi rade normalno." : "Neki sistemi su degradovani."}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-mono ml-6" style={{ color: "var(--color-txt-4)" }}>
              Poslednje ažuriranje: {data ? formatUpdatedAt(data.updated_at) : "—"}
            </p>
          </div>
        )}

        {/* Services */}
        <div className="mb-10 sm:mb-12">
          <h2 className="font-display font-bold text-base sm:text-lg mb-4" style={{ color: "var(--color-txt-1)" }}>Servisi</h2>
          <div className="flex flex-col overflow-hidden" style={{ border: "1px solid var(--color-border)" }}>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
            ) : error ? (
              <div className="px-5 py-8 text-center text-sm font-mono" style={{ color: "var(--color-txt-4)", background: "var(--color-ink-200)" }}>
                Podaci o servisima nisu dostupni.
              </div>
            ) : data?.services.map((svc, i) => (
              <div key={i} className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 gap-3"
                style={{ borderBottom: i < (data.services.length - 1) ? "1px solid var(--color-border)" : "none", background: "var(--color-ink-200)" }}>
                <span className="font-mono text-xs sm:text-sm truncate" style={{ color: "var(--color-txt-2)" }}>{svc.name}</span>
                <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                  <span className="text-[10px] sm:text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>{formatLatency(svc.latency)}</span>
                  <StatusBadge status={svc.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active incidents */}
        {!loading && !error && activeIncidents.length > 0 && (
          <div className="mb-10 sm:mb-12">
            <h2 className="font-display font-bold text-base sm:text-lg mb-4" style={{ color: "var(--color-txt-1)" }}>Aktivni incidenti</h2>
            <div className="flex flex-col gap-3">
              {activeIncidents.map((inc) => (
                <div key={inc.id} className="p-4 sm:p-5" style={{ background: "rgba(186,117,23,0.06)", border: "1px solid rgba(186,117,23,0.25)" }}>
                  <div className="flex items-start gap-2 mb-3 flex-wrap">
                    <SeverityDot severity={inc.severity} />
                    <span className="font-bold text-sm flex-1 min-w-0" style={{ color: "var(--color-txt-1)" }}>{inc.title}</span>
                    <StatusBadge status={inc.status} />
                  </div>
                  <div className="flex flex-col gap-2">
                    {inc.updates.map((u, i) => (
                      <div key={i} className="flex gap-2 sm:gap-3 text-xs font-mono">
                        <span className="shrink-0" style={{ color: "var(--color-txt-4)" }}>{inc.date} {u.time}</span>
                        <span style={{ color: "var(--color-txt-3)" }}>{u.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Past incidents */}
        {!loading && !error && (
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg mb-4" style={{ color: "var(--color-txt-1)" }}>Istorija incidenata</h2>
            {pastIncidents.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm font-mono" style={{ color: "var(--color-txt-4)", background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
                Nema prethodnih incidenata.
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:gap-4">
                {pastIncidents.map((inc) => (
                  <div key={inc.id} style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}>
                    <div className="flex items-start sm:items-center justify-between px-4 sm:px-5 py-3 gap-3 flex-wrap"
                      style={{ borderBottom: "1px solid var(--color-border)" }}>
                      <div className="flex items-start gap-2 min-w-0">
                        <SeverityDot severity={inc.severity} />
                        <span className="font-semibold text-sm" style={{ color: "var(--color-txt-1)" }}>{inc.title}</span>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap">
                        <span className="text-[10px] sm:text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>{formatDate(inc.date)}</span>
                        <StatusBadge status={inc.status} />
                      </div>
                    </div>
                    <div className="px-4 sm:px-5 py-3 flex flex-col gap-2">
                      {inc.updates.map((u, i) => (
                        <div key={i} className="flex gap-2 sm:gap-3 text-xs font-mono">
                          <span className="shrink-0" style={{ color: "var(--color-txt-4)" }}>{u.time}</span>
                          <span style={{ color: "var(--color-txt-3)" }}>{u.message}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Loading skeletons for incidents */}
        {loading && (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-5 animate-pulse" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", height: 100 }} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

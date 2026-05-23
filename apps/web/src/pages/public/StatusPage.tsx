import { useEffect, useState } from "react";
import { env } from "../../lib/env";
import { Link } from "react-router-dom";
import { LogoMark } from "../../shared/components/icons";
import { useNamespace } from "../../i18n/useNamespace";
import { useLanguage } from "../../shared/hooks/useLanguage";
import { UptimeGraph } from "../../features/dashboard/components/uptime/UptimeGraph";

/* ─── Types ──────────────────────────────────────────────── */
type ServiceStatus    = "operational" | "degraded" | "outage";
type IncidentStatus   = "investigating" | "identified" | "monitoring" | "resolved";
type IncidentSeverity = "minor" | "major" | "critical";

interface Service { name: string; status: ServiceStatus; latency: number | null; }
interface IncidentUpdate { time: string; message: string; }
interface Incident {
  id: string; date: string; resolvedAt: string | null;
  title: string; severity: IncidentSeverity; status: IncidentStatus;
  updates: IncidentUpdate[];
}
interface StatusData {
  updated_at: string; has_active_incident: boolean;
  services: Service[]; incidents: Incident[];
}

/* ─── Config maps ────────────────────────────────────────── */
const SVC_COLOR: Record<ServiceStatus, { color: string; bg: string; dot: string }> = {
  operational: { color: "#1D9E75", bg: "rgba(29,158,117,0.12)",  dot: "#1D9E75" },
  degraded:    { color: "#BA7517", bg: "rgba(186,117,23,0.12)",  dot: "#BA7517" },
  outage:      { color: "#D4537E", bg: "rgba(212,83,126,0.12)",  dot: "#D4537E" },
};
const INC_COLOR: Record<IncidentStatus, { color: string; bg: string }> = {
  investigating: { color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
  identified:    { color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
  monitoring:    { color: "#378ADD", bg: "rgba(55,138,221,0.12)" },
  resolved:      { color: "#1D9E75", bg: "rgba(29,158,117,0.10)" },
};
const SEV_COLOR: Record<IncidentSeverity, string> = { minor: "#BA7517", major: "#D4537E", critical: "#D4537E" };

/* ─── Components ─────────────────────────────────────────── */
function StatusBadge({ status, label }: { status: ServiceStatus | IncidentStatus; label: string }) {
  const cfg = SVC_COLOR[status as ServiceStatus] ?? INC_COLOR[status as IncidentStatus];
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold font-mono whitespace-nowrap shrink-0"
      style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.color}30` }}>
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: cfg.color }} />
      {label}
    </span>
  );
}

function SeverityDot({ severity }: { severity: IncidentSeverity }) {
  return <span className="w-2 h-2 rounded-full shrink-0 mt-0.75" style={{ background: SEV_COLOR[severity] }} />;
}

function SkeletonRow({ last }: { last?: boolean }) {
  return (
    <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 animate-pulse"
      style={{ background: "var(--color-ink-200)", borderBottom: last ? "none" : "1px solid var(--color-border)" }}>
      <div className="h-3 w-32 sm:w-48 rounded" style={{ background: "var(--color-ink-400)" }} />
      <div className="flex items-center gap-3">
        <div className="h-3 w-10 rounded hidden sm:block" style={{ background: "var(--color-ink-400)" }} />
        <div className="h-5 w-24 rounded" style={{ background: "var(--color-ink-400)" }} />
      </div>
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────── */
export default function StatusPage() {
  const { t } = useNamespace("misc");
  const { language } = useLanguage();
  const [data, setData]       = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(false);

  useEffect(() => { window.scrollTo({ top: 0 }); }, []);

  useEffect(() => {
    const base = env.VITE_API_URL;
    fetch(`${base}/status?lang=${language}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() as Promise<StatusData>; })
      .then(d  => { setData(d); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, [language]);

  const allOk           = data?.services.every(s => s.status === "operational") ?? false;
  const anyOutage       = data?.services.some(s => s.status === "outage") ?? false;
  const activeIncidents = data?.incidents.filter(i => i.status !== "resolved") ?? [];
  const pastIncidents   = data?.incidents.filter(i => i.status === "resolved") ?? [];

  const overallColor  = anyOutage ? "#D4537E" : allOk ? "#1D9E75" : "#BA7517";
  const overallBg     = anyOutage ? "rgba(212,83,126,0.06)" : allOk ? "rgba(29,158,117,0.06)" : "rgba(186,117,23,0.06)";
  const overallBorder = anyOutage ? "rgba(212,83,126,0.25)" : allOk ? "rgba(29,158,117,0.25)" : "rgba(186,117,23,0.25)";
  const overallMsg    = loading ? t("status.loading") : error ? t("status.unavailable") : anyOutage ? t("status.someDown") : allOk ? t("status.allOk") : t("status.degraded");

  const locale = language === "sr-Cyrl" ? "sr-Cyrl-RS" : language === "hu" ? "hu-HU" : language === "fr" ? "fr-FR" : language === "en" ? "en-GB" : "sr-Latn-RS";

  function formatUpdatedAt(iso: string) {
    return new Date(iso).toLocaleString(locale, { dateStyle: "long", timeStyle: "short" });
  }
  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--color-ink-100)" }}>

      {/* Nav */}
      <header className="border-b sticky top-0 z-10"
        style={{ borderColor: "var(--color-border)", background: "color-mix(in srgb, var(--color-ink-200) 92%, transparent)", backdropFilter: "blur(10px)" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <LogoMark size={24} className="bg-primary-900 text-white light-logo shrink-0" />
            <span className="font-display font-bold text-sm truncate" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
            <span className="text-[10px] font-mono shrink-0 ml-0.5" style={{ color: "var(--color-txt-4)" }}>{t("status.path")}</span>
          </Link>
          <Link to="/" className="text-sm transition-colors hover:text-primary-300 shrink-0 ml-4" style={{ color: "var(--color-txt-3)" }}>← {t("changelog.back")}</Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

        {/* ── Today header ── */}
        <div className="mb-8">
          <div className="font-mono text-[10px] tracking-widest uppercase mb-2" style={{ color: "var(--color-txt-4)" }}>
            {t("status.label")}
          </div>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="font-display font-bold tracking-tight" style={{ fontSize: "clamp(1.5rem,4vw,2.25rem)", color: "var(--color-txt-1)", lineHeight: 1.1 }}>
                {overallMsg}
              </h1>
              <p className="font-mono text-[11px] mt-1.5" style={{ color: "var(--color-txt-4)" }}>
                {new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>

            {/* Incident pill */}
            {!loading && !error && (
              <div className="flex items-center gap-2 px-3 py-2 shrink-0"
                style={{ background: data?.has_active_incident ? "rgba(186,117,23,0.08)" : "rgba(29,158,117,0.08)", border: `1px solid ${data?.has_active_incident ? "rgba(186,117,23,0.3)" : "rgba(29,158,117,0.3)"}` }}>
                <span className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: data?.has_active_incident ? "#BA7517" : "#1D9E75", animation: data?.has_active_incident ? "pulse 2s infinite" : "none" }} />
                <span className="font-mono text-[10px] font-bold tracking-widest"
                  style={{ color: data?.has_active_incident ? "#BA7517" : "#1D9E75" }}>
                  {data?.has_active_incident ? t("status.activeIncident") : t("status.noIncidents")}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ── Overall banner ── */}
        {!loading && !error && (
          <div className="mb-8 px-4 sm:px-5 py-4 relative overflow-hidden"
            style={{ background: overallBg, border: `1px solid ${overallBorder}` }}>
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{ background: `linear-gradient(90deg, transparent, ${overallColor}, transparent)` }} />
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="w-2.5 h-2.5 rounded-full shrink-0 animate-pulse" style={{ background: overallColor }} />
              <span className="font-mono text-[11px] font-bold tracking-widest" style={{ color: overallColor }}>
                {allOk ? "OPERATIONAL" : anyOutage ? "OUTAGE" : "DEGRADED"}
              </span>
              <span className="font-mono text-[11px]" style={{ color: "var(--color-txt-4)" }}>·</span>
              <span className="font-mono text-[11px]" style={{ color: "var(--color-txt-4)" }}>
                {data ? t("status.updated", { time: formatUpdatedAt(data.updated_at) }) : "—"}
              </span>
            </div>
          </div>
        )}
        {loading && (
          <div className="mb-8 h-12 animate-pulse rounded-none"
            style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }} />
        )}

        {/* ── Services ── */}
        <div className="mb-10 sm:mb-12">
          <h2 className="font-display font-bold text-base sm:text-lg mb-3" style={{ color: "var(--color-txt-1)" }}>{t("status.sections.services")}</h2>
          <div className="flex flex-col overflow-hidden" style={{ border: "1px solid var(--color-border)" }}>
            {loading
              ? Array.from({ length: 6 }).map((_, i, a) => <SkeletonRow key={i} last={i === a.length - 1} />)
              : error
              ? (
                <div className="px-5 py-10 text-center font-mono text-sm" style={{ color: "var(--color-txt-4)", background: "var(--color-ink-200)" }}>
                  {t("status.empty.noServices")}
                </div>
              )
              : data?.services.map((svc, i, arr) => {
                  const cfg = SVC_COLOR[svc.status];
                  return (
                    <div key={i} className="flex items-center px-4 sm:px-5 py-3 sm:py-3.5"
                      style={{ borderBottom: i < arr.length - 1 ? "1px solid var(--color-border)" : "none", background: "var(--color-ink-200)" }}>
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: cfg.dot }} />
                        <span className="font-mono text-xs sm:text-sm truncate" style={{ color: "var(--color-txt-2)" }}>{svc.name}</span>
                      </div>
                      <div className="flex items-center gap-3 sm:gap-4 shrink-0 ml-3">
                        <span className="font-mono text-[10px] sm:text-[11px] tabular-nums w-14 text-right" style={{ color: "var(--color-txt-4)" }}>
                          {svc.latency !== null ? `${svc.latency}ms` : "—"}
                        </span>
                        <StatusBadge status={svc.status} label={t(`status.serviceStatus.${svc.status === "outage" ? "down" : svc.status}`)} />
                      </div>
                    </div>
                  );
                })
            }
          </div>
        </div>

        {/* ── Uptime graph ── */}
        {!loading && !error && (
          <div className="mb-10 sm:mb-12">
            <h2 className="font-display font-bold text-base sm:text-lg mb-3" style={{ color: "var(--color-txt-1)" }}>Uptime — poslednjih 30 dana</h2>
            <UptimeGraph />
          </div>
        )}

        {/* ── Active incidents ── */}
        {!loading && !error && activeIncidents.length > 0 && (
          <div className="mb-10 sm:mb-12">
            <h2 className="font-display font-bold text-base sm:text-lg mb-3" style={{ color: "var(--color-txt-1)" }}>{t("status.sections.activeIncidents")}</h2>
            <div className="flex flex-col gap-3">
              {activeIncidents.map(inc => (
                <div key={inc.id} className="p-4 sm:p-5"
                  style={{ background: "rgba(186,117,23,0.06)", border: "1px solid rgba(186,117,23,0.25)" }}>
                  <div className="flex items-start gap-2 mb-3 flex-wrap">
                    <SeverityDot severity={inc.severity} />
                    <span className="font-bold text-sm flex-1 min-w-0" style={{ color: "var(--color-txt-1)" }}>{inc.title}</span>
                    <StatusBadge status={inc.status} label={t(`status.incidentStatus.${inc.status}`)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {inc.updates.map((u, i) => (
                      <div key={i} className="grid gap-x-3 text-[11px] font-mono" style={{ gridTemplateColumns: "5rem 1fr" }}>
                        <span className="tabular-nums" style={{ color: "var(--color-txt-4)" }}>{u.time}</span>
                        <span style={{ color: "var(--color-txt-3)" }}>{u.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Past incidents ── */}
        {!loading && !error && (
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg mb-3" style={{ color: "var(--color-txt-1)" }}>{t("status.sections.history")}</h2>
            {pastIncidents.length === 0 ? (
              <div className="px-5 py-10 text-center font-mono text-sm"
                style={{ color: "var(--color-txt-4)", background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
                {t("status.empty.noIncidents")}
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:gap-4">
                {pastIncidents.map(inc => (
                  <div key={inc.id} style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}>
                    <div className="flex items-start sm:items-center justify-between px-4 sm:px-5 py-3 gap-3 flex-wrap"
                      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <SeverityDot severity={inc.severity} />
                        <div className="min-w-0">
                          <span className="font-semibold text-sm block" style={{ color: "var(--color-txt-1)" }}>{inc.title}</span>
                          <span className="font-mono text-[10px]" style={{ color: "var(--color-txt-4)" }}>{inc.id}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap">
                        <span className="font-mono text-[10px] sm:text-[11px]" style={{ color: "var(--color-txt-4)" }}>{formatDate(inc.date)}</span>
                        <StatusBadge status={inc.status} label={t(`status.incidentStatus.${inc.status}`)} />
                      </div>
                    </div>
                    <div className="px-4 sm:px-5 py-3 flex flex-col gap-1.5">
                      {inc.updates.map((u, i) => (
                        <div key={i} className="grid gap-x-3 text-[11px] font-mono" style={{ gridTemplateColumns: "4rem 1fr" }}>
                          <span className="tabular-nums" style={{ color: "var(--color-txt-4)" }}>{u.time}</span>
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
          <div className="flex flex-col gap-4 mt-4">
            {[120, 80, 100].map((h, i) => (
              <div key={i} className="animate-pulse" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", height: h }} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../../../shared/components/icons";

declare const __APP_VERSION__: string;
const VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "26.5.18";

type ServiceStatus = "operational" | "degraded" | "outage";

interface ServiceRow { name: string; status: ServiceStatus; latency: number | null; }
interface StatusData { updated_at: string; services: ServiceRow[]; }

const STATUS_CFG: Record<ServiceStatus, { label: string; color: string; dot: string }> = {
  operational: { label: "Radi",        color: "text-good", dot: "bg-good" },
  degraded:    { label: "Degradovano", color: "text-warn", dot: "bg-warn" },
  outage:      { label: "Nedostupno",  color: "text-bad",  dot: "bg-bad"  },
};

const VISIBLE = ["Web aplikacija", "REST API", "Baza podataka", "QR evidencija", "Storage servis"];

function StatusDot({ status, animate }: { status: ServiceStatus; animate?: boolean }) {
  const cfg = STATUS_CFG[status];
  return (
    <span className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}${animate && status === "operational" ? " animate-pulse" : ""}`} />
  );
}

function ArrowIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

export function AppInfoCard() {
  const [status, setStatus] = useState<StatusData | null>(null);

  useEffect(() => {
    const base = import.meta.env.VITE_API_URL ?? "";
    fetch(`${base}/status`)
      .then(r => r.ok ? r.json() as Promise<StatusData> : Promise.reject())
      .then(setStatus)
      .catch(() => {});
  }, []);

  const visibleServices = status?.services.filter(s => VISIBLE.includes(s.name)) ?? [];
  const allOk   = visibleServices.length > 0 && visibleServices.every(s => s.status === "operational");
  const anyDown = visibleServices.some(s => s.status === "outage");
  const overallStatus: ServiceStatus = anyDown ? "outage" : allOk ? "operational" : status ? "degraded" : "operational";
  const overallCfg = STATUS_CFG[overallStatus];

  return (
    <div className="border border-border bg-ink-200">

      {/* ── Header strip ── */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-ink-300">
        <div className="flex items-center gap-2.5">
          <LogoMark size={20} className="bg-primary-900 text-white shrink-0" />
          <span className="font-mono text-[10.5px] tracking-[.16em] uppercase font-semibold text-txt-2">Tapiz LMS</span>
          <span className="font-mono text-[10px] text-txt-4">v{VERSION}</span>
        </div>
        <Link
          to="/status"
          className={`flex items-center gap-1.5 font-mono text-[10px] tracking-[.08em] uppercase transition-colors hover:text-primary-300 ${overallCfg.color}`}
        >
          <StatusDot status={overallStatus} animate />
          {status ? (allOk ? "Svi sistemi rade" : anyDown ? "Incident aktivan" : "Degradovano") : "Status sistema"}
          <ExternalIcon />
        </Link>
      </div>

      {/* ── Two-column body ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-border">

        {/* Left: service status */}
        <div className="bg-ink-200 p-4 flex flex-col">
          <div className="font-mono text-[9.5px] tracking-[.2em] uppercase text-txt-4 mb-3">Servisi</div>

          {status === null ? (
            <div className="flex flex-col gap-2.5 flex-1">
              {VISIBLE.map(name => (
                <div key={name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-ink-400 animate-pulse shrink-0" />
                    <span className="font-mono text-[11px] text-txt-4">{name}</span>
                  </div>
                  <span className="font-mono text-[10px] text-txt-4">—</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 flex-1">
              {visibleServices.map(svc => {
                const cfg = STATUS_CFG[svc.status];
                return (
                  <div key={svc.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <StatusDot status={svc.status} />
                      <span className="font-mono text-[11px] text-txt-2 truncate">{svc.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {svc.latency !== null && (
                        <span className="font-mono text-[10px] text-txt-4 tabular-nums">{svc.latency}ms</span>
                      )}
                      <span className={`font-mono text-[10px] font-semibold ${cfg.color}`}>{cfg.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {status && (
            <div className="mt-4 pt-3 border-t border-border font-mono text-[9.5px] text-txt-4">
              Ažurirano: {new Date(status.updated_at).toLocaleTimeString("sr-Latn-RS", { hour: "2-digit", minute: "2-digit" })}
            </div>
          )}
        </div>

        {/* Right: identity + info + links */}
        <div className="bg-ink-200 p-4 flex flex-col gap-4">

          {/* Mini identity block — inspired by AboutSection */}
          <div className="flex items-center gap-3 pb-4 border-b border-border">
            <LogoMark size={36} className="bg-primary-900 text-white shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-txt-1 leading-tight">Tapiz LMS</div>
              <div className="font-mono text-[10px] text-txt-4 leading-snug mt-0.5">
                Evidencija prisustva i bodova<br />za obrazovne institucije.
              </div>
            </div>
            <span className="ml-auto shrink-0 px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest text-primary-300 border border-primary-300/30 bg-primary-300/8">
              RELEASE
            </span>
          </div>

          {/* Info rows */}
          <div className="flex flex-col gap-1.5">
            {[
              { label: "Verzija",    value: `v${VERSION}` },
              { label: "Okruženje", value: "Production" },
              { label: "Autor",     value: "Tapiz Labs" },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between py-1.5 border-b border-border last:border-b-0">
                <span className="font-mono text-[10.5px] text-txt-4">{label}</span>
                <span className="font-mono text-[10.5px] text-txt-2 font-semibold">{value}</span>
              </div>
            ))}
          </div>

          {/* Links */}
          <div className="flex flex-col gap-1.5 mt-auto">
            {[
              { label: "Istorija izmena", to: "/changelog" },
              { label: "Status sistema",  to: "/status" },
            ].map(({ label, to }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center justify-between px-3 py-2 bg-ink-300 border border-border hover:border-border-hi hover:bg-ink-400 transition-colors no-underline"
              >
                <span className="font-mono text-[11px] text-txt-2 group-hover:text-txt-1 transition-colors">{label}</span>
                <span className="text-txt-4 group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all">
                  <ArrowIcon />
                </span>
              </Link>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

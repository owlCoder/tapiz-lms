import { Link } from "react-router-dom";
import { LogoMark } from "../../shared/components/icons";

const SERVICES = [
  { name: "Web aplikacija",        status: "operational",  latency: "42ms" },
  { name: "REST API",              status: "operational",  latency: "38ms" },
  { name: "QR evidencija",         status: "operational",  latency: "61ms" },
  { name: "Autentikacija (2FA)",   status: "operational",  latency: "29ms" },
  { name: "Baza podataka",         status: "operational",  latency: "12ms" },
  { name: "Storage servis",        status: "degraded",     latency: "340ms" },
  { name: "Email notifikacije",    status: "operational",  latency: "95ms" },
];

const INCIDENTS = [
  {
    id: "INC-2026-003",
    date: "2026-05-14",
    title: "Povišena latencija storage servisa",
    status: "investigating",
    severity: "minor",
    updates: [
      { time: "14:32", text: "Identifikovan problem sa storage provajderom. Tim radi na rešenju." },
      { time: "14:15", text: "Povećan broj grešaka pri upload-u fajlova. Istraživanje u toku." },
    ],
  },
  {
    id: "INC-2026-002",
    date: "2026-05-08",
    title: "Kratkotrajna nedostupnost API-a",
    status: "resolved",
    severity: "minor",
    updates: [
      { time: "03:47", text: "Servis vraćen u normalan rad. Uzrok: planirano ažuriranje baze." },
      { time: "03:31", text: "API nedostupan tokom migracije baze podataka." },
    ],
  },
  {
    id: "INC-2026-001",
    date: "2026-04-29",
    title: "Sporadični timeout-i na QR skeniranju",
    status: "resolved",
    severity: "minor",
    updates: [
      { time: "11:20", text: "Problem rešen. Deploy novog release-a sa optimizacijom." },
      { time: "10:55", text: "Identifikovana greška u validaciji QR tokena pod visokim opterećenjem." },
    ],
  },
];

const UPTIME = [
  { month: "Dec", pct: 99.98 },
  { month: "Jan", pct: 99.95 },
  { month: "Feb", pct: 100 },
  { month: "Mar", pct: 99.97 },
  { month: "Apr", pct: 99.91 },
  { month: "Maj", pct: 99.94 },
];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { color: string; bg: string; label: string }> = {
    operational:   { color: "#1D9E75", bg: "rgba(29,158,117,0.12)", label: "Radi normalno" },
    degraded:      { color: "#BA7517", bg: "rgba(186,117,23,0.12)", label: "Degradovano" },
    outage:        { color: "#D4537E", bg: "rgba(212,83,126,0.12)", label: "Nedostupno" },
    investigating: { color: "#BA7517", bg: "rgba(186,117,23,0.12)", label: "Istraživanje" },
    resolved:      { color: "#1D9E75", bg: "rgba(29,158,117,0.1)",  label: "Rešeno" },
  };
  const s = map[status] ?? map.operational;
  return (
    <span className="flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold font-mono"
      style={{ color: s.color, background: s.bg, border: `1px solid ${s.color}30` }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
      {s.label}
    </span>
  );
}

function SeverityDot({ severity }: { severity: string }) {
  const colors: Record<string, string> = { minor: "#BA7517", major: "#D4537E", critical: "#D4537E" };
  return <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colors[severity] ?? "#BA7517" }} />;
}

export default function StatusPage() {
  const allOperational = SERVICES.every(s => s.status === "operational");
  const activeIncidents = INCIDENTS.filter(i => i.status !== "resolved");

  return (
    <div className="min-h-screen" style={{ background: "var(--color-ink-100)" }}>
      {/* Nav */}
      <header className="border-b" style={{ borderColor: "var(--color-border)", background: "var(--color-ink-200)" }}>
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark size={24} className="bg-primary-900 text-white" />
            <span className="font-display font-bold text-sm" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
            <span className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>/status</span>
          </Link>
          <Link to="/" className="text-sm transition-colors hover:text-primary-300" style={{ color: "var(--color-txt-3)" }}>← Nazad</Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-12">

        {/* Overall status */}
        <div className="mb-12 p-6 relative overflow-hidden"
          style={{ background: allOperational ? "rgba(29,158,117,0.06)" : "rgba(186,117,23,0.06)", border: `1px solid ${allOperational ? "rgba(29,158,117,0.25)" : "rgba(186,117,23,0.25)"}` }}>
          <div className="h-px absolute top-0 left-0 right-0"
            style={{ background: `linear-gradient(90deg, transparent, ${allOperational ? "#1D9E75" : "#BA7517"}, transparent)` }} />
          <div className="flex items-center gap-3 mb-1">
            <span className="w-3 h-3 rounded-full animate-pulse" style={{ background: allOperational ? "#1D9E75" : "#BA7517" }} />
            <span className="font-display font-bold text-xl" style={{ color: "var(--color-txt-1)" }}>
              {allOperational ? "Svi sistemi rade normalno." : "Neki sistemi su degradovani."}
            </span>
          </div>
          <p className="text-sm font-mono ml-6" style={{ color: "var(--color-txt-4)" }}>
            Poslednje ažuriranje: {new Date().toLocaleString("sr-Latn-RS", { dateStyle: "long", timeStyle: "short" })}
          </p>
        </div>

        {/* Services */}
        <div className="mb-12">
          <h2 className="font-display font-bold text-lg mb-4" style={{ color: "var(--color-txt-1)" }}>Servisi</h2>
          <div className="flex flex-col" style={{ border: "1px solid var(--color-border)" }}>
            {SERVICES.map((svc, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3.5"
                style={{ borderBottom: i < SERVICES.length - 1 ? "1px solid var(--color-border)" : "none", background: "var(--color-ink-200)" }}>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm" style={{ color: "var(--color-txt-2)" }}>{svc.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>{svc.latency}</span>
                  <StatusBadge status={svc.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Uptime */}
        <div className="mb-12">
          <h2 className="font-display font-bold text-lg mb-4" style={{ color: "var(--color-txt-1)" }}>Uptime (poslednjih 6 meseci)</h2>
          <div className="flex items-end gap-3 p-6" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
            {UPTIME.map((m, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>{m.pct}%</span>
                <div className="w-full" style={{ height: `${(m.pct - 99.8) * 500}px`, minHeight: 8, background: m.pct === 100 ? "#1D9E75" : m.pct > 99.95 ? "#378ADD" : "#BA7517" }} />
                <span className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>{m.month}</span>
              </div>
            ))}
            <div className="ml-4 text-right">
              <div className="font-display font-black text-3xl" style={{ color: "#1D9E75" }}>99.96%</div>
              <div className="text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>prosečni uptime</div>
            </div>
          </div>
        </div>

        {/* Active incidents */}
        {activeIncidents.length > 0 && (
          <div className="mb-12">
            <h2 className="font-display font-bold text-lg mb-4" style={{ color: "var(--color-txt-1)" }}>Aktivni incidenti</h2>
            {activeIncidents.map((inc) => (
              <div key={inc.id} className="p-5 mb-3" style={{ background: "rgba(186,117,23,0.06)", border: "1px solid rgba(186,117,23,0.25)" }}>
                <div className="flex items-center gap-2 mb-2">
                  <SeverityDot severity={inc.severity} />
                  <span className="font-bold text-sm" style={{ color: "var(--color-txt-1)" }}>{inc.title}</span>
                  <StatusBadge status={inc.status} />
                </div>
                <div className="ml-4 flex flex-col gap-2 mt-3">
                  {inc.updates.map((u, i) => (
                    <div key={i} className="flex gap-3 text-xs font-mono">
                      <span style={{ color: "var(--color-txt-4)", flexShrink: 0 }}>{inc.date} {u.time}</span>
                      <span style={{ color: "var(--color-txt-3)" }}>{u.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Past incidents */}
        <div>
          <h2 className="font-display font-bold text-lg mb-4" style={{ color: "var(--color-txt-1)" }}>Istorija incidenata</h2>
          <div className="flex flex-col gap-4">
            {INCIDENTS.filter(i => i.status === "resolved").map((inc) => (
              <div key={inc.id} style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}>
                <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: "1px solid var(--color-border)" }}>
                  <div className="flex items-center gap-2">
                    <SeverityDot severity={inc.severity} />
                    <span className="font-semibold text-sm" style={{ color: "var(--color-txt-1)" }}>{inc.title}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>{inc.date}</span>
                    <StatusBadge status={inc.status} />
                  </div>
                </div>
                <div className="px-5 py-3 flex flex-col gap-2">
                  {inc.updates.map((u, i) => (
                    <div key={i} className="flex gap-3 text-xs font-mono">
                      <span style={{ color: "var(--color-txt-4)", flexShrink: 0 }}>{u.time}</span>
                      <span style={{ color: "var(--color-txt-3)" }}>{u.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

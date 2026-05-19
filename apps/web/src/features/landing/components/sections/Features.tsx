import { useState } from "react";
import { useNamespace } from '../../../../i18n/useNamespace';

/* ─── Mockup visuals per tab ─────────────────────────────── */

function MockupAsistent() {
  return (
    <div className="w-full h-full flex flex-col font-mono text-xs" style={{ color: "var(--color-txt-3)" }}>
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 px-4 py-3 shrink-0" style={{ borderBottom: "1px solid var(--color-border)" }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#FF5F57" }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#FFBD2E" }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#28CA41" }} />
        <span className="ml-3 text-[10px]" style={{ color: "var(--color-txt-4)" }}>tapiz · QR sesija</span>
      </div>
      <div className="flex-1 p-5 flex flex-col gap-4 overflow-hidden">
        {/* Session header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold" style={{ color: "var(--color-txt-1)" }}>Matematika 2 · Vežbe</div>
            <div className="text-[10px] mt-0.5" style={{ color: "var(--color-txt-4)" }}>Sreda 10:00 · Sala B12</div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1" style={{ background: "rgba(29,158,117,0.12)", border: "1px solid rgba(29,158,117,0.3)" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
            <span className="text-[10px] font-bold" style={{ color: "#1D9E75" }}>AKTIVAN</span>
          </div>
        </div>
        {/* QR placeholder */}
        <div className="flex gap-4 items-start">
          <div className="shrink-0 w-20 h-20 flex items-center justify-center" style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="5" y="5" width="3" height="3" fill="currentColor" />
              <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="16" y="5" width="3" height="3" fill="currentColor" />
              <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="5" y="16" width="3" height="3" fill="currentColor" />
              <path d="M14 14h.01M18 14h.01M14 18h.01M18 18h.01M16 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="flex-1 flex flex-col gap-2">
            <div className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>PRISUSTVO · REALNO VREME</div>
            {[
              { name: "Marko Nikolić", t: "10:03", ok: true },
              { name: "Ana Savić", t: "10:04", ok: true },
              { name: "Jovan Petrović", t: "10:06", ok: true },
              { name: "Milica Đ.", t: "—", ok: false },
            ].map((s, i) => (
              <div key={i} className="flex items-center justify-between py-1.5 px-2" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }}>
                <span className="text-[11px]" style={{ color: "var(--color-txt-2)" }}>{s.name}</span>
                <span className="text-[10px]" style={{ color: s.ok ? "#1D9E75" : "var(--color-txt-4)" }}>{s.ok ? `✓ ${s.t}` : "čeka"}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Refresh bar */}
        <div>
          <div className="flex items-center justify-between text-[10px] mb-1" style={{ color: "var(--color-txt-4)" }}>
            <span>Osvežavanje koda</span><span style={{ color: "#378ADD" }}>18s</span>
          </div>
          <div className="h-1" style={{ background: "var(--color-ink-400)" }}>
            <div className="h-full" style={{ width: "60%", background: "#378ADD" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function MockupStudent() {
  return (
    <div className="w-full h-full flex flex-col font-mono text-xs" style={{ color: "var(--color-txt-3)" }}>
      <div className="flex items-center gap-1.5 px-4 py-3 shrink-0" style={{ borderBottom: "1px solid var(--color-border)" }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#FF5F57" }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#FFBD2E" }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#28CA41" }} />
        <span className="ml-3 text-[10px]" style={{ color: "var(--color-txt-4)" }}>tapiz · moji predmeti</span>
      </div>
      <div className="flex-1 p-5 flex flex-col gap-3 overflow-hidden">
        <div className="text-[11px] font-bold" style={{ color: "var(--color-txt-1)" }}>Tvoj napredak · Semestar 2</div>
        {[
          { name: "Matematika 2", prisutno: 11, ukupno: 13, bodovi: 68, max: 100, accent: "#378ADD" },
          { name: "Fizika", prisutno: 9, ukupno: 12, bodovi: 52, max: 80, accent: "#1D9E75" },
          { name: "Programiranje", prisutno: 13, ukupno: 13, bodovi: 91, max: 100, accent: "#534AB7" },
        ].map((p, i) => (
          <div key={i} className="p-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold" style={{ color: "var(--color-txt-1)" }}>{p.name}</span>
              <span className="text-[10px]" style={{ color: p.accent }}>{p.bodovi}/{p.max} bod.</span>
            </div>
            <div className="h-1 mb-1" style={{ background: "var(--color-ink-400)" }}>
              <div className="h-full transition-all" style={{ width: `${(p.prisutno / p.ukupno) * 100}%`, background: p.accent }} />
            </div>
            <div className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>{p.prisutno}/{p.ukupno} prisustvo</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MockupBezbednost() {
  return (
    <div className="w-full h-full flex flex-col font-mono text-xs" style={{ color: "var(--color-txt-3)" }}>
      <div className="flex items-center gap-1.5 px-4 py-3 shrink-0" style={{ borderBottom: "1px solid var(--color-border)" }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#FF5F57" }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#FFBD2E" }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#28CA41" }} />
        <span className="ml-3 text-[10px]" style={{ color: "var(--color-txt-4)" }}>tapiz · bezbednost naloga</span>
      </div>
      <div className="flex-1 p-5 flex flex-col gap-4 overflow-hidden">
        {/* 2FA status */}
        <div className="flex items-center justify-between p-3" style={{ background: "rgba(83,74,183,0.08)", border: "1px solid rgba(83,74,183,0.25)" }}>
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#534AB7" strokeWidth="2" strokeLinecap="round"><path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" /><path d="M9 12l2 2 4-4" /></svg>
            <span className="text-[11px] font-semibold" style={{ color: "var(--color-txt-1)" }}>Dvofaktorska zaštita</span>
          </div>
          <span className="text-[10px] font-bold" style={{ color: "#1D9E75" }}>AKTIVNA</span>
        </div>
        {/* Active sessions */}
        <div>
          <div className="text-[10px] mb-2 font-bold" style={{ color: "var(--color-txt-4)" }}>AKTIVNE SESIJE</div>
          {[
            { device: "Chrome · Windows", loc: "Novi Sad, RS", current: true },
            { device: "Mobile · Android", loc: "Novi Sad, RS", current: false },
          ].map((s, i) => (
            <div key={i} className="flex items-center justify-between py-2 px-3 mb-1" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }}>
              <div>
                <div className="text-[11px]" style={{ color: "var(--color-txt-1)" }}>{s.device}</div>
                <div className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>{s.loc}</div>
              </div>
              {s.current
                ? <span className="text-[10px] font-bold" style={{ color: "#1D9E75" }}>TRENUTNA</span>
                : <button className="text-[10px]" style={{ color: "#D4537E", background: "none", border: "none", cursor: "pointer" }}>Odjavi</button>
              }
            </div>
          ))}
        </div>
        {/* Audit log */}
        <div>
          <div className="text-[10px] mb-2 font-bold" style={{ color: "var(--color-txt-4)" }}>AUDIT LOG</div>
          {[
            { action: "Prijava", time: "danas 10:02" },
            { action: "Promena lozinke", time: "pre 3 dana" },
            { action: "2FA aktiviran", time: "pre 7 dana" },
          ].map((l, i) => (
            <div key={i} className="flex items-center justify-between text-[10px] py-1.5" style={{ borderBottom: i < 2 ? "1px solid var(--color-border)" : "none" }}>
              <span style={{ color: "var(--color-txt-2)" }}>{l.action}</span>
              <span style={{ color: "var(--color-txt-4)" }}>{l.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Tab data ────────────────────────────────────────────── */

const TAB_META = [
  {
    id: "asistent",
    accent: "#378ADD",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" fill="none" /><rect x="5.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" fill="none" /><rect x="16.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" fill="none" /><rect x="5.5" y="16.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <polyline points="14,16 16,18 20,13" />
      </svg>
    ),
    mockup: <MockupAsistent />,
    featureAccents: ["#378ADD", "#BA7517", "#1D9E75", "#534AB7"],
  },
  {
    id: "student",
    accent: "#1D9E75",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="3" />
        <circle cx="12" cy="17" r="1.2" fill="currentColor" stroke="none" />
        <path d="M9 7h6M9 10h4" />
      </svg>
    ),
    mockup: <MockupStudent />,
    featureAccents: ["#378ADD", "#1D9E75", "#534AB7", "#D4537E"],
  },
  {
    id: "bezbednost",
    accent: "#534AB7",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    mockup: <MockupBezbednost />,
    featureAccents: ["#534AB7", "#378ADD", "#1D9E75", "#D4537E"],
  },
];

export function Features() {
  const { t } = useNamespace('landing');
  const [active, setActive] = useState(0);

  const TABS = [
    {
      ...TAB_META[0],
      label: t("landing.features.tabs.assistants"),
      headline: t("landing.features.assistants.headline"),
      sub: t("landing.features.assistants.description"),
      features: [
        { label: t("landing.navbar.features.qrAttendance"), title: t("features.assistants.qr.title", "Scanning in 2 seconds"), body: t("features.assistants.qr.body", "Rolling QR code that refreshes every 30s."), accent: "#378ADD" },
        { label: t("landing.navbar.features.scoresheets"), title: t("features.assistants.scores.title", "Direct entry, auto-scoring"), body: t("features.assistants.scores.body", "Auto sum, threshold and CSV/PDF export."), accent: "#BA7517" },
        { label: t("landing.navbar.features.analytics"), title: t("features.assistants.analytics.title", "Real-time trends"), body: t("features.assistants.analytics.body", "Dashboard per subject, group and student."), accent: "#1D9E75" },
        { label: t("landing.navbar.features.qrAttendance", "CALENDAR"), title: t("features.assistants.calendar.title", "Session overview"), body: t("features.assistants.calendar.body", "Plan sessions, students always know the next one."), accent: "#534AB7" },
      ],
    },
    {
      ...TAB_META[1],
      label: t("landing.features.tabs.students"),
      headline: t("landing.features.students.headline"),
      sub: t("landing.features.students.description"),
      features: [
        { label: t("landing.navbar.features.qrAttendance"), title: t("features.students.qr.title", "Attendance in 2 seconds"), body: t("features.students.qr.body", "Open Tapiz, point camera — confirmed instantly."), accent: "#378ADD" },
        { label: t("landing.navbar.features.scoresheets"), title: t("features.students.results.title", "Scores and attendance live"), body: t("features.students.results.body", "See results as soon as entered."), accent: "#1D9E75" },
        { label: t("landing.navbar.features.analytics", "CALENDAR"), title: t("features.students.calendar.title", "Session schedule"), body: t("features.students.calendar.body", "All upcoming sessions in one place."), accent: "#534AB7" },
        { label: t("landing.navbar.features.analytics", "NOTIFICATIONS"), title: t("features.students.notif.title", "Session notifications"), body: t("features.students.notif.body", "Alerts about new sessions and scores."), accent: "#D4537E" },
      ],
    },
    {
      ...TAB_META[2],
      label: t("landing.features.tabs.security"),
      headline: t("landing.features.security.headline"),
      sub: t("landing.features.security.description"),
      features: [
        { label: "2FA", title: t("features.security.twofa.title", "Two-factor authentication"), body: t("features.security.twofa.body", "TOTP via Google Authenticator."), accent: "#534AB7" },
        { label: "ROLLING QR", title: t("features.security.qr.title", "QR that can't be misused"), body: t("features.security.qr.body", "30s refresh, bound to student and session."), accent: "#378ADD" },
        { label: "AUDIT LOG", title: t("features.security.audit.title", "Action transparency"), body: t("features.security.audit.body", "Who, when and what changed — always visible."), accent: "#1D9E75" },
        { label: t("landing.navbar.features.security", "PRIVACY"), title: t("features.security.privacy.title", "Roles and permissions"), body: t("features.security.privacy.body", "Strict separation — assistants see only their students."), accent: "#D4537E" },
      ],
    },
  ];

  const tab = TABS[active];

  return (
    <section id="features" style={{ background: "var(--color-ink-100)" }} className="py-24 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-14">
          <div className="kicker text-primary-300 mb-3">{t("landing.features.kicker")}</div>
          <h2 className="font-display text-[clamp(1.8rem,4vw,3rem)] font-bold tracking-[-0.03em] leading-tight text-txt-1 max-w-lg">
            {t("landing.features.headline")}
          </h2>
          <p className="text-sm mt-3 max-w-md" style={{ color: "var(--color-txt-3)" }}>
            {t("landing.features.description")}
          </p>
        </div>

        {/* Tab bar */}
        <div className="flex mb-0" style={{ borderBottom: "1px solid var(--color-border)" }}>
          {TABS.map((tabItem, i) => (
            <button
              key={tabItem.id}
              onClick={() => setActive(i)}
              className="relative flex items-center gap-2 px-5 py-3 text-sm font-semibold transition-colors duration-150"
              style={{
                color: active === i ? "var(--color-txt-1)" : "var(--color-txt-4)",
                background: "transparent",
                border: "none",
                borderBottom: active === i ? `2px solid ${tabItem.accent}` : "2px solid transparent",
                marginBottom: -1,
                cursor: "pointer",
                fontFamily: "var(--font-display)",
              }}
            >
              <span style={{ color: active === i ? tabItem.accent : "var(--color-txt-4)", transition: "color 0.15s" }}>{tabItem.icon}</span>
              {tabItem.label}
            </button>
          ))}
        </div>

        {/* Main content: left text + right mockup */}
        <div
          key={active}
          className="grid grid-cols-1 lg:grid-cols-2 gap-0"
          style={{ border: "1px solid var(--color-border)", borderTop: "none", animation: "fadeUp 0.3s ease both" }}
        >
          {/* Left: feature list */}
          <div className="p-8 flex flex-col justify-between" style={{ borderRight: "1px solid var(--color-border)" }}>
            <div>
              <h3 className="font-display text-2xl font-bold tracking-tight text-txt-1 mb-3">{tab.headline}</h3>
              <p className="text-sm leading-relaxed mb-8" style={{ color: "var(--color-txt-3)" }}>{tab.sub}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-px" style={{ background: "var(--color-border)" }}>
                {tab.features.map((f, i) => (
                  <div
                    key={i}
                    className="beam-card group relative overflow-hidden p-5 transition-colors duration-200"
                    style={{ background: "var(--color-ink-200)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-ink-300)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "var(--color-ink-200)")}
                  >
                    <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ background: `linear-gradient(90deg, transparent, ${f.accent}, transparent)` }} />
                    <div className="text-[10px] font-bold tracking-widest mb-2" style={{ color: f.accent }}>{f.label}</div>
                    <div className="text-sm font-semibold mb-1" style={{ color: "var(--color-txt-1)" }}>{f.title}</div>
                    <div className="text-xs leading-relaxed" style={{ color: "var(--color-txt-4)" }}>{f.body}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: mockup panel */}
          <div
            className="relative overflow-hidden"
            style={{ background: "var(--color-ink-300)", minHeight: 420 }}
          >
            {/* Radial glow */}
            <div className="absolute inset-0 pointer-events-none"
              style={{ background: `radial-gradient(ellipse at 70% 20%, ${tab.accent}10 0%, transparent 60%)` }} />
            {/* Corner accent squares like unkey */}
            <div className="absolute top-4 right-4 w-6 h-6" style={{ background: tab.accent, opacity: 0.7 }} />
            <div className="absolute bottom-4 left-4 w-4 h-4" style={{ background: tab.accent, opacity: 0.4 }} />
            <div className="absolute bottom-8 right-8 w-3 h-3" style={{ border: `1px solid ${tab.accent}`, opacity: 0.5 }} />

            {/* Mockup window */}
            <div className="absolute inset-6 overflow-hidden" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", boxShadow: "0 24px 64px -16px rgba(0,0,0,0.5)" }}>
              {tab.mockup}
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

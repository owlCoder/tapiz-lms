// pages/public/LandingPage.tsx
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { LogoMark } from "../../components/icons";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

// ─── Icons ────────────────────────────────────────────────────────────────────
const ArrowRight = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Check = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Star = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="currentColor" stroke="none" />
  </svg>
);

// ─── Types ────────────────────────────────────────────────────────────────────
interface Feature {
  icon: React.ReactNode;
  label: string;
  title: string;
  body: string;
  color: string;
  accent: string;
}

// ─── Noise texture ────────────────────────────────────────────────────────────
const NOISE = `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

// ─── NAVBAR ───────────────────────────────────────────────────────────────────
function Navbar() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-100 transition-all duration-300 ${
        scrolled
          ? "bg-[rgba(4,11,22,0.88)] border-b border-white/10 backdrop-blur-xl saturate-180"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <LogoMark size={28} bgFill="#185FA5" bgOpacity={1} />
          <span className="text-white font-bold text-lg tracking-tight">Tapiz</span>
          <span className="text-[10px] font-semibold tracking-wide px-2 py-0.5 rounded-full bg-[rgba(55,138,221,0.15)] text-[#85B7EB] border border-[rgba(55,138,221,0.25)]">
            {APP_VERSION}
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-2">
          {!isLoading && !isAuthenticated && (
            <>
              <a
                href="#features"
                className="text-white/50 hover:text-white/85 text-sm px-3 py-1.5 rounded-lg transition-colors duration-150"
              >
                Funkcionalnosti
              </a>
              <Link
                to="/login"
                className="text-white/70 hover:text-white text-sm px-3.5 py-1.5 rounded-lg border border-white/10 hover:border-white/20 transition-all duration-150"
              >
                Prijava
              </Link>
              <Link
                to="/register"
                className="text-white text-sm font-semibold px-4 py-1.5 rounded-lg bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-[0_2px_12px_rgba(55,138,221,0.35)] hover:shadow-[0_4px_18px_rgba(55,138,221,0.5)] hover:-translate-y-px transition-all duration-150"
              >
                Registracija
              </Link>
            </>
          )}
          {!isLoading && isAuthenticated && (
            <>
            <span className="text-white text-sm">Dobrodošli, <span className="font-medium pr-1">{user?.firstName} {user?.lastName}</span></span> 
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

// ─── HERO DASHBOARD MOCKUP ───────────────────────────────────────────────────
function DashboardMockup() {
  const bars = [38, 55, 47, 68, 72, 65, 80];
  const days = ["P", "U", "S", "Č", "P", "S", "N"];
  return (
    <div className="w-full rounded-2xl bg-[rgba(9,22,42,0.9)] border border-[rgba(55,138,221,0.2)] overflow-hidden shadow-2xl shadow-black/50 backdrop-blur-sm">
      {/* Titlebar */}
      <div className="flex items-center gap-1.5 px-3.5 py-2.5 border-b border-white/10 bg-white/5">
        {["#FF5F57", "#FFBD2E", "#28C840"].map((c, i) => (
          <span key={i} className="w-2.5 h-2.5 rounded-full opacity-70" style={{ background: c }} />
        ))}
        <span className="flex-1 text-center text-[10px] text-white/30 tracking-wide">tapiz.site</span>
      </div>

      {/* Top nav strip */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
        <div className="flex items-center gap-1.5">
          <LogoMark size={20} />
          <span className="text-[11px] font-bold text-white">Tapiz</span>
        </div>
        <div className="flex gap-3">
          {["Studenti", "Predmeti", "Analitika"].map((l, i) => (
            <span
              key={i}
              className={`text-[9px] ${i === 0 ? "text-[#85B7EB] font-semibold" : "text-white/40 font-normal"}`}
            >
              {l}
            </span>
          ))}
        </div>
        <div className="w-5.5 h-5.5 rounded-full bg-[rgba(55,138,221,0.25)] flex items-center justify-center">
          <span className="text-[8px] text-[#85B7EB] font-bold">JD</span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col gap-3">
        {/* Stat row */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Prisustvo", value: "92%", color: "#1D9E75" },
            { label: "Studenti", value: "234", color: "#378ADD" },
            { label: "Poeni", value: "1,284", color: "#BA7517" },
          ].map((s, i) => (
            <div key={i} className="p-2 rounded-lg bg-white/5 border border-white/10">
              <div className="text-[7px] text-white/40 uppercase tracking-wider mb-0.5">{s.label}</div>
              <div className="text-base font-extrabold tracking-tight" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Two column: chart + QR */}
        <div className="grid grid-cols-[1fr_0.8fr] gap-2">
          <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
            <div className="text-[7px] text-white/40 uppercase tracking-wider mb-2">Prisustvo — ova nedelja</div>
            <div className="flex items-end gap-1.5 h-12.5">
              {bars.map((h, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                  <div
                    className="w-full rounded-sm transition-all duration-300"
                    style={{
                      height: `${h * 0.5}px`,
                      background: i === 6 ? "linear-gradient(to top, #185FA5, #85B7EB)" : "rgba(55,138,221,0.3)",
                    }}
                  />
                  <span className="text-[6px] text-white/30">{days[i]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-[rgba(55,138,221,0.1)] border border-[rgba(55,138,221,0.2)] flex flex-col items-center justify-center gap-1.5">
            <div className="text-[7px] text-white/40 uppercase tracking-wider">QR sesija</div>
            <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
              <rect x="3" y="3" width="14" height="14" rx="2.5" stroke="#378ADD" strokeWidth="1.5" fill="none" />
              <rect x="6" y="6" width="5" height="5" rx="1" fill="#378ADD" />
              <rect x="27" y="3" width="14" height="14" rx="2.5" stroke="#378ADD" strokeWidth="1.5" fill="none" />
              <rect x="30" y="6" width="5" height="5" rx="1" fill="#378ADD" />
              <rect x="3" y="27" width="14" height="14" rx="2.5" stroke="#378ADD" strokeWidth="1.5" fill="none" />
              <rect x="6" y="30" width="5" height="5" rx="1" fill="#378ADD" />
              <rect x="21" y="21" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="28" y="21" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="35" y="21" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="21" y="28" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="35" y="28" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="21" y="35" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="28" y="35" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="35" y="35" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
            </svg>
            <div className="text-[7px] text-[#85B7EB] px-2 py-0.5 bg-[rgba(55,138,221,0.2)] rounded-full flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#1D9E75] inline-block animate-pulse" />
              Aktivan · 28s
            </div>
          </div>
        </div>

        {/* Student list mini */}
        <div className="rounded-lg bg-white/5 border border-white/10 overflow-hidden">
          <div className="flex justify-between px-2.5 py-1.5 border-b border-white/10">
            <span className="text-[7px] text-white/40 uppercase tracking-wider">Poslednje aktivnosti</span>
            <span className="text-[7px] text-[#378ADD] hover:text-white transition-colors cursor-pointer">Vidi sve →</span>
          </div>
          {[
            { name: "Ana Popović", action: "Prisustvo potvrđeno", time: "2m", ok: true },
            { name: "Marko Jović", action: "Bod dodat · UVIT", time: "5m", ok: true },
            { name: "Nina Stanić", action: "Izostanak evidentiran", time: "12m", ok: false },
          ].map((r, i) => (
            <div key={i} className={`flex items-center gap-2 px-2.5 py-1.5 ${i < 2 ? "border-b border-white/10" : ""}`}>
              <div
                className="w-4.5 h-4.5 rounded-full shrink-0 flex items-center justify-center text-[6px] font-bold"
                style={{
                  background: r.ok ? "rgba(29,158,117,0.2)" : "rgba(226,75,74,0.15)",
                  color: r.ok ? "#1D9E75" : "#E24B4A",
                }}
              >
                {r.name.split(" ").map(n => n[0]).join("")}
              </div>
              <div className="flex-1">
                <div className="text-[8px] font-semibold text-white/80">{r.name}</div>
                <div className="text-[7px] text-white/40">{r.action}</div>
              </div>
              <span className="text-[7px] text-white/30">{r.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── HERO ─────────────────────────────────────────────────────────────────────
export function Hero() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden pt-28 px-6 md:px-8">
      <div className="absolute inset-0 bg-linear-to-br from-[#050f24] via-[#020810] to-[#020810] pointer-events-none" />
      <div className="absolute top-[20%] left-[-5%] w-125 h-125 rounded-full pointer-events-none bg-radial-gradient from-[rgba(12,68,124,0.4)] from-0% via-transparent via-70% to-transparent animate-float" />
      <div className="absolute top-[10%] right-[5%] w-140 h-140 rounded-full pointer-events-none bg-radial-gradient from-[rgba(55,138,221,0.1)] from-0% via-transparent via-65% to-transparent animate-float-reverse" />
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(55,138,221,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(55,138,221,0.03)_1px,transparent_1px)] bg-size-[64px_64px] mask-[radial-gradient(ellipse_80%_100%_at_20%_50%,black_30%,transparent_100%)]" />
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: NOISE }} />

      <div className="relative z-10 w-full max-w-6xl mx-auto grid gap-8 md:gap-12 grid-cols-1 [grid-template-areas:'text''mockup''action'] md:grid-cols-2 md:[grid-template-areas:'text_mockup''action_mockup'] md:items-center">
        <div className="[grid-area:text] flex flex-col items-center md:items-start text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.25 pl-1.5 rounded-full mb-6 bg-[rgba(55,138,221,0.08)] border border-[rgba(55,138,221,0.2)] animate-fade-up">
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide bg-[rgba(55,138,221,0.25)] text-[#85B7EB]">NOVO</span>
            <span className="text-[11px] text-white/60 tracking-wide">Analitika & Tabele · Napredne statistike</span>
          </div>
          <h1 className="text-[clamp(2.4rem,4.5vw,3.8rem)] font-black leading-[1.05] tracking-tighter text-white mb-4 animate-fade-up [animation-delay:0.08s]">
            Evidencija<br />prisustva i poena<br />
            <span className="bg-linear-to-r from-[#85B7EB] to-[#378ADD] bg-clip-text text-transparent">bez papira.</span>
          </h1>
          <p className="text-base leading-relaxed text-white/50 max-w-md mx-auto md:mx-0 mb-8 animate-fade-up [animation-delay:0.16s]">
            Tapiz digitalizuje ceo tok — QR skeniranje, bodovne tabele i duboka analitika za asistente i studente FTN-a.
          </p>
        </div>

        <div className="[grid-area:action] flex flex-col items-center md:items-start">
          <div className="flex flex-wrap justify-center md:justify-start gap-2.5 mb-8 animate-fade-up [animation-delay:0.24s]">
            {!isLoading && (
              isAuthenticated ? (
                <Link
                  to={user?.role === "assistant" ? "/assistant" : "/dashboard"}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-lg shadow-[#378ADD]/30 hover:shadow-xl hover:shadow-[#378ADD]/40 hover:-translate-y-0.5 transition-all duration-150"
                >
                  Prelazak na dashboard <ArrowRight size={14} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-lg shadow-[#378ADD]/30 hover:shadow-xl hover:shadow-[#378ADD]/40 hover:-translate-y-0.5 transition-all duration-150"
                  >
                    Kreirajte nalog <ArrowRight size={14} />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white/70 bg-white/10 border border-white/20 hover:bg-white/20 hover:text-white transition-all duration-150"
                  >
                    Imam nalog
                  </Link>
                </>
              )
            )}
          </div>
          <div className="flex flex-wrap justify-center md:justify-start gap-4 animate-fade-up [animation-delay:0.32s]">
            {["QR skeniranje", "Bodovne tabele", "2FA sigurnost", "Analitika"].map((chip, i) => (
              <span key={i} className="flex items-center gap-1.5 text-[11px] text-white/40">
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6l3 3 5-5" stroke="#378ADD" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {chip}
              </span>
            ))}
          </div>
        </div>

        <div className="[grid-area:mockup] mx-auto w-full max-w-[90%] md:max-w-full transition-all duration-500 ease-out transform-[perspective(1200px)_rotateY(-4deg)_rotateX(2deg)] hover:transform-[perspective(1200px)_rotateY(0deg)_rotateX(0deg)] animate-fade-up animate-delay-200">
          <DashboardMockup />
        </div>
      </div>
    </section>
  );
}

// ─── STATS ────────────────────────────────────────────────────────────────────
// ─── FEATURES ─────────────────────────────────────────────────────────────────
const FEATURES: Feature[] = [
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <rect x="5.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <rect x="16.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <rect x="5.5" y="16.5" width="2" height="2" rx=".4" fill="currentColor" />
        <polyline points="14,16 16,18 20,13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "QR PRISUSTVO",
    title: "Skeniranje za 2 sekunde",
    body: "Jedinstveni QR kod koji se osvežava svakih 30 sekundi. Studenti skeniraju, evidencija je gotova. Bez papira, bez greške.",
    color: "rgba(55,138,221,0.1)",
    accent: "#378ADD",
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M3 3v18h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M7 16l4-5 4 3 5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "ANALITIKA",
    title: "Trendovi u realnom vremenu",
    body: "Vizuelizacija prisustva, poređenje predmeta i individualni napredak studenata — sve na jednom dashboard-u.",
    color: "rgba(29,158,117,0.1)",
    accent: "#1D9E75",
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M3 9h18M3 14h18M9 9v9M15 9v9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    ),
    label: "BODOVNE TABELE",
    title: "Direktan unos, auto-scoring",
    body: "Unosite bodove direktno u tabelu. Automatski zbir, prag za prolaz, export u CSV. Sve sačuvano u cloud okruženju.",
    color: "rgba(186,117,23,0.1)",
    accent: "#BA7517",
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="7" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".6" />
        <rect x="11" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".6" />
        <rect x="15" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".3" />
      </svg>
    ),
    label: "KALENDAR",
    title: "Pregled svih sesija",
    body: "Kalendar predavanja i vežbi za asistente i studente. Uvek znate kada je sledeća sesija na repertoaru.",
    color: "rgba(83,74,183,0.1)",
    accent: "#534AB7",
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M1 21v-1.5C1 17.02 4.69 15 9 15M16.5 12.5l1.5 1.5 3-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19" cy="17" r="4" stroke="currentColor" strokeWidth="1.5" fill="none" />
      </svg>
    ),
    label: "STUDENTI",
    title: "Potpuna evidencija",
    body: "Napredna pretraga, filteri po predmetu ili grupi, prikaz napretka svakog studenta kroz semestar.",
    color: "rgba(212,83,126,0.1)",
    accent: "#D4537E",
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "BEZBEDNOST",
    title: "2FA za sve korisnike",
    body: "Dvofaktorska autentikacija (TOTP) štiti svaki nalog. Vaši akademski podaci su u sigurnim rukama.",
    color: "rgba(55,138,221,0.1)",
    accent: "#378ADD",
  },
];

function Features() {
  return (
    <section id="features" className="bg-[#040b16] pb-10 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <span className="text-xs font-bold tracking-wider text-[#378ADD] block mb-3">FUNKCIONALNOSTI</span>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-4 leading-tight">
            Sve što vam treba,<br />na jednom mestu.
          </h2>
          <p className="text-base text-white/50 max-w-lg mx-auto">
            Tapiz pokriva ceo tok od evidencije prisustva do detaljne analitike napretka studenata.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <div
              key={i}
              className="group p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm cursor-default transition-all duration-300 hover:-translate-y-1 hover:border-[rgba(55,138,221,0.4)] hover:shadow-lg hover:shadow-[#378ADD]/10"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors duration-300 group-hover:bg-opacity-20"
                style={{ background: `${f.accent}20`, color: f.accent }}
              >
                {f.icon}
              </div>
              <span className="text-[10px] font-bold tracking-wider block mb-1.5 opacity-80" style={{ color: f.accent }}>{f.label}</span>
              <h3 className="text-lg font-bold text-white mb-2 tracking-tight">{f.title}</h3>
              <p className="text-sm leading-relaxed text-white/50">{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── SPLIT SECTION ────────────────────────────────────────────────────────────
function SplitSection() {
  return (
    <section className="bg-[#020810] py-20 px-6">
       <div className="text-center mb-14">
          <span className="text-xs font-bold tracking-wider text-[#378ADD] block mb-3">FUNKCIONALNOSTI</span>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-4 leading-tight">
            Student, asistent,<br />ili profesor?
          </h2>
          <p className="text-base text-white/50 max-w-lg mx-auto">
            Tapiz pokriva ceo tok nevezano da li ste student ili deo nastavnog osoblja.
          </p>
        </div>
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="relative rounded-2xl bg-linear-to-br from-[rgba(12,68,124,0.4)] to-[rgba(4,11,22,0.8)] border border-[rgba(55,138,221,0.3)] p-8 overflow-hidden group hover:border-[rgba(55,138,221,0.5)] transition-all duration-300">
          <div className="absolute -top-15 -right-15 w-50 h-50 rounded-full bg-radial-gradient from-[rgba(55,138,221,0.15)] to-transparent" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-5 bg-[rgba(55,138,221,0.2)] border border-[rgba(55,138,221,0.4)] text-[11px] font-bold tracking-wide text-[#85B7EB]">
            ZA ASISTENTE
          </div>
          <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-3 leading-tight">
            Upravljajte predmetima<br />bez frke.
          </h3>
          <p className="text-sm text-white/50 leading-relaxed mb-6">
            QR evidencija, bodovne tabele i analitike — sve na jednom mestu.
          </p>
          <ul className="list-none p-0 m-0 mb-8 flex flex-col gap-2.5">
            {["Generišite QR kod za svaku sesiju", "Pratite prisustvo u realnom vremenu", "Vodite bodovne tabele po predmetu", "Analizirajte trendove napretka", "Upravljajte studentima i grupama"].map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-white/60">
                <span className="w-4.5 h-4.5 rounded-full flex items-center justify-center bg-[rgba(55,138,221,0.25)] text-[#85B7EB] shrink-0">
                  <Check size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#85B7EB] hover:text-white transition-colors duration-150"
          >
            Registrujte se kao asistent <ArrowRight size={13} />
          </Link>
        </div>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-8 relative overflow-hidden group hover:border-white/20 transition-all duration-300">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-5 bg-white/10 border border-white/20 text-[11px] font-bold tracking-wide text-white/60">
            ZA STUDENTE
          </div>
          <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-3 leading-tight">
            Pratite sopstveni<br />napredak.
          </h3>
          <p className="text-sm text-white/50 leading-relaxed mb-6">
            Sve evidencije i rezultati — uvek dostupni, uvek tačni.
          </p>
          <ul className="list-none p-0 m-0 mb-8 flex flex-col gap-2.5">
            {["Skeniranje QR koda za prisustvo", "Pregled evidencije po predmetu", "Bodovne tabele i lični rezultati", "Kalendar sesija i rokova", "Notifikacije o terminima"].map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-white/50">
                <span className="w-4.5 h-4.5 rounded-full flex items-center justify-center bg-white/10 text-white/40 shrink-0">
                  <Check size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-white/50 hover:text-white transition-colors duration-150"
          >
            Registrujte se kao student <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── CTA ─────────────────────────────────────────────────────────────────────
function CTA() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const testimonials = [
    { name: "Ana Savić", role: "Student", text: "Pratim svoje bodove iz vežbi bez cimanja — apsolutno preporučujem." },
    { name: "Nemanja Petrović", role: "Asistent", text: "Napokon jedna platforma koja radi sve kako treba. QR skeniranje je spas." },
  ];

  return (
    <section className="relative w-full py-24 px-6 bg-[#020810] overflow-hidden">
      <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,rgba(55,138,221,0.03)_0px,rgba(55,138,221,0.03)_2px,transparent_2px,transparent_8px),repeating-linear-gradient(135deg,rgba(55,138,221,0.02)_0px,rgba(55,138,221,0.02)_1px,transparent_1px,transparent_6px)] pointer-events-none" />
      <div className="absolute top-[-30%] left-[-20%] w-[140%] h-[140%] bg-[linear-gradient(125deg,rgba(55,138,221,0)_0%,rgba(55,138,221,0.05)_40%,rgba(55,138,221,0.12)_50%,rgba(55,138,221,0)_65%)] rotate-15 pointer-events-none animate-beam-slide" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-radial-gradient from-[rgba(12,68,124,0.3)] to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center gap-12">
        <div>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-linear-to-r from-white via-white to-[#85B7EB] bg-clip-text text-transparent mb-5 leading-tight">
            Spremni za digitalnu<br />evidenciju?
          </h2>
          <p className="text-base text-white/60 max-w-md mx-auto mb-8 leading-relaxed">
            Pridružite se već stotinama korisnika koji su pojednostavili evidenciju prisustva i bodova.
          </p>
          {!isLoading && (
            isAuthenticated ? (
              <Link
                to={user?.role === "assistant" ? "/assistant" : "/dashboard"}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-base font-bold text-white bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-lg shadow-[#378ADD]/30 hover:shadow-xl hover:shadow-[#378ADD]/40 hover:-translate-y-0.5 transition-all duration-150"
              >
                Prelazak na dashboard <ArrowRight />
              </Link>
            ) : (
              <div className="flex gap-3 justify-center flex-wrap">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-base font-bold text-white bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-lg shadow-[#378ADD]/30 hover:shadow-xl hover:shadow-[#378ADD]/40 hover:-translate-y-0.5 transition-all duration-150"
                >
                  Kreirajte nalog <ArrowRight />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-xl text-base font-semibold text-white/70 bg-white/10 border border-white/20 hover:bg-white/20 hover:text-white transition-all duration-150"
                >
                  Imam nalog
                </Link>
              </div>
            )
          )}
        </div>

        <div className="w-full border-t border-[rgba(55,138,221,0.2)] pt-10 flex flex-wrap justify-center gap-8 items-center">
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-1 text-[#F5B042]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} />
              ))}
            </div>
            <span className="text-sm text-white/50">
              <strong className="text-[#85B7EB]">4.9/5</strong> na osnovu 95+ recenzija
            </span>
          </div>
          <div className="flex gap-6 flex-wrap justify-center">
            {testimonials.map((t, i) => (
              <div key={i} className="max-w-xs text-left bg-white/10 rounded-xl p-4 border border-white/20 backdrop-blur-sm">
                <p className="text-sm text-white/70 italic m-0 mb-1.5">"{t.text}"</p>
                <div className="text-xs text-[#85B7EB] font-semibold">{t.name}</div>
                <div className="text-xs text-white/40">{t.role}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── FOOTER ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="bg-[#020810] py-8 px-6 border-t border-white/10">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <LogoMark size={20} bgFill="#185FA5" bgOpacity={1} />
          <span className="text-sm text-white/40 font-medium">Tapiz · &copy; Tapiz Labs {new Date().getFullYear()} · Sva prava zadržana.</span>
        </div>
        <div className="flex gap-6">
          {[["Prijava", "/login"], ["Registracija", "/register"]].map(([label, to]) => (
            <Link
              key={to}
              to={to}
              className="text-sm text-white/30 hover:text-white/60 transition-colors duration-150"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}

// ─── PAGE ─────────────────────────────────────────────────────────────────────
export default function LandingPage() {
  return (
    <div className="bg-[#020810] min-h-screen scroll-smooth">
      <style>
        {`
          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(18px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes float {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-28px); }
          }
          @keyframes floatReverse {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(28px); }
          }
          @keyframes bounce-custom {
            0%, 100% { transform: translateX(-50%) translateY(0); }
            60% { transform: translateX(-50%) translateY(8px); }
          }
          @keyframes beamSlide {
            0% { transform: rotate(10deg) translateX(-5%) translateY(-5%); opacity: 0.4; }
            100% { transform: rotate(20deg) translateX(8%) translateY(8%); opacity: 1; }
          }
          .animate-fade-up {
            animation: fadeUp 0.5s ease both;
          }
          .animate-float {
            animation: float 14s ease-in-out infinite;
          }
          .animate-float-reverse {
            animation: floatReverse 10s ease-in-out infinite;
          }
          .animate-bounce-custom {
            animation: bounce-custom 2.5s ease-in-out infinite;
          }
          .animate-beam-slide {
            animation: beamSlide 12s ease-in-out infinite alternate;
          }
          .bg-radial-gradient {
            background: radial-gradient(circle, var(--tw-gradient-stops));
          }
          body {
            scroll-behavior: smooth;
          }
          ::-webkit-scrollbar {
            width: 8px;
          }
          ::-webkit-scrollbar-track {
            background: #020810;
          }
          ::-webkit-scrollbar-thumb {
            background: #378ADD;
            border-radius: 4px;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: #1D6FB0;
          }
        `}
      </style>
      <Navbar />
      <Hero />
      <Features />
      <SplitSection />
      <CTA />
      <Footer />
    </div>
  );
}
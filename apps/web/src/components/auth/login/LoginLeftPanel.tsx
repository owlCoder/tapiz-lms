// components/auth/LoginLeftPanel.tsx
import { LogoMark } from "../../../components/icons";
import { DecorativeIllustration } from "../../../components/shared/DecorativeIllustration";

export default function LoginLeftPanel() {
  return (
<div
  className="hidden lg:flex lg:w-[46%] flex-col justify-between relative overflow-hidden
    /* Light mode: darker, muted browns */
    bg-[radial-gradient(ellipse_at_30%_40%,#8a6840,#6b4e28_50%,#4a3518_100%)]
    /* Dark mode: near-black bronze, very subtle */
    dark:bg-[radial-gradient(ellipse_at_30%_40%,#3a2818,#2a1c10_50%,#1a1108_100%)]"
>
  {/* Animated gradient sweep – very subtle, almost invisible */}
  <div
    className="absolute inset-0 opacity-20 pointer-events-none animate-gradient-sweep
      /* Light mode: barely visible warm sweep */
      bg-[linear-gradient(125deg,transparent_0%,rgba(160,128,64,0.15)_50%,transparent_100%)]
      /* Dark mode: minimal bronze reflection */
      dark:bg-[linear-gradient(125deg,transparent_0%,rgba(201,159,110,0.1)_50%,transparent_100%)]"
    style={{ backgroundSize: "200% 100%" }}
  />

      {/* Grain texture overlay */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grain)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Floating orbs */}
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary-400/20 blur-3xl animate-float-slow" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-primary-300/15 blur-2xl animate-float-reverse" />
      <div className="absolute top-1/3 left-1/4 w-72 h-72 rounded-full bg-primary-700/70 blur-2xl animate-pulse" />
      <div className="absolute bottom-20 right-20 w-48 h-48 rounded-full bg-primary-500/20 blur-3xl animate-float" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-primary-600/10 blur-3xl animate-spin-slow" />

      {/* Brand */}
      <div
        className="relative z-10 flex items-center gap-3 p-8"
        style={{ animation: "var(--animate-fade-in-down)" }}
      >
        <div className="transition-all duration-300 hover:scale-105">
          <LogoMark size={38} />
        </div>
        <div>
          <p className="text-white font-bold text-xl tracking-tight drop-shadow-lg">Tapiz</p>
          <p className="text-white/40 text-xs font-medium">Fakultet tehničkih nauka, UNS</p>
        </div>
      </div>

      {/* Illustration */}
      <div
        className="relative z-10 flex justify-center py-4"
        style={{ animation: "var(--animate-scale-in)", animationDelay: "150ms" }}
      >
        <div className="relative group">
          <div className="absolute inset-0 rounded-3xl bg-primary-400/20 blur-2xl scale-105 transition-all duration-500 group-hover:scale-110 group-hover:bg-primary-400/30" />
          <div className="relative bg-white/5 backdrop-blur-md p-6 rounded-3xl shadow-2xl border border-white/20 transition-all duration-300 group-hover:border-white/30">
            <DecorativeIllustration />
          </div>
        </div>
      </div>

      {/* Bottom stats & features */}
      <div
        className="relative z-10 p-8 space-y-5"
        style={{ animation: "var(--animate-fade-in-up)", animationDelay: "300ms" }}
      >
        <p className="text-white text-2xl font-bold leading-tight drop-shadow">
          Evidencija prisustva<br />i poena — bez papira.
        </p>

        <div className="flex flex-wrap gap-2">
          {["QR skeniranje", "Bodovne tabele", "Statistike uživo", "2FA sigurnost"].map((feature, idx) => (
            <span
              key={idx}
              className="px-3 py-1 text-xs font-medium rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white/80 transition-all duration-200 hover:bg-white/20 hover:scale-105"
            >
              {feature}
            </span>
          ))}
        </div>

        <div className="space-y-3 pt-1">
          <div className="flex gap-6">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-glow animate-pulse" />
              <span className="text-white/50 text-xs">91.9% veća produktivnost</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-blue-400 shadow-glow animate-pulse" />
              <span className="text-white/50 text-xs">24/7 pristup</span>
            </div>
          </div>

          <div className="w-full max-w-55">
            <div className="flex justify-between text-white/40 text-[10px] mb-1">
              <span>Prosečno prisustvo</span>
              <span>92%</span>
            </div>
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-primary-300 to-primary-100 rounded-full animate-progress-fill"
                style={{ width: "92%" }}
              />
            </div>
          </div>
        </div>

        {/* Mini stat cards */}
        <div className="flex flex-wrap gap-3 mt-3">
          {[
            {
              icon: (
                <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" fill="white" fillOpacity="0.8" />
              ),
              label: "Aktivni korisnici",
              value: "+234",
              sub: "ovog semestra",
            },
            {
              icon: (
                <path d="M12 2L15 8.5L22 9.5L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9.5L9 8.5L12 2Z" fill="white" fillOpacity="0.8" stroke="white" strokeWidth="0.5" />
              ),
              label: "Ukupno poena",
              value: "1,284",
              sub: "(+12%)",
            },
            {
              icon: (
                <path d="M19 4H18V2H16V4H8V2H6V4H5C3.89 4 3.01 4.9 3.01 6L3 20C3 21.1 3.89 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM19 20H5V10H19V20ZM19 8H5V6H19V8ZM7 12H12V17H7V12Z" fill="white" fillOpacity="0.8" />
              ),
              label: "Prosečno prisustvo",
              value: "92%",
              sub: "(143/156)",
            },
          ].map(({ icon, label, value, sub }, i) => (
            <div
              key={i}
              className="flex-1 min-w-32.5 p-3 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center gap-3"
            >
              <div className="w-8 h-8 rounded-full bg-primary-400/30 flex items-center justify-center text-white">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {icon}
                </svg>
              </div>
              <div>
                <p className="text-white/80 text-xs font-medium">{label}</p>
                <p className="text-white text-sm font-semibold">
                  {value} <span className="text-white/40 text-[10px]">{sub}</span>
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-1.5 pt-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`w-1.5 h-1.5 rounded-full transition-all duration-700 ${i === 1 ? "bg-white w-4 shadow-glow" : "bg-gray-300"}`}
            />
          ))}
        </div>
      </div>

      {/* Edge reflections */}
      <div className="absolute top-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-white/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-white/10 to-transparent" />
    </div>
  );
}
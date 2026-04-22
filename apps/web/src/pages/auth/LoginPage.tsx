// Login page with email/password form and system health badge.
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { LogoMark, Alert, Mail, EyeOff, Eye, ArrowRight, Check, LockIcon } from "../../components/icons";
import StatusBadge from "../../components/ui/feedback/StatusBadge";
import { Button } from "../../components/ui/forms/Button";
import { AxiosError } from "axios";
import { DecorativeIllustration } from "../../components/shared/DecorativeIllustration";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [error, setError] = useState("");

  const [twoFactorPending, setTwoFactorPending] = useState(false);
  const [twoFactorEmail, setTwoFactorEmail] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();

  const triggerShake = (msg: string) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authService.login(email, password);
      if (res.data.twoFactorRequired) {
        setTwoFactorPending(true);
        setTwoFactorEmail(res.data.email!);
        setLoading(false);
        return;
      }
      login(res.data.token!, res.data.role!, res.data.firstName!, res.data.lastName!);
      navigate(res.data.role === "assistant" ? "/assistant" : "/dashboard", { replace: true });
    } catch (err) {
      const error = err as AxiosError;
      if (error.response) {
        // Server responded with a status code outside 2xx
        const status = error.response.status;
        if (status === 401) {
          triggerShake("Pogrešno korisničko ime ili lozinka.");
        } else if (status === 403) {
          triggerShake("Nalog je deaktiviran. Kontaktirajte administratora.");
        } else if (status === 429) {
          triggerShake("Previše pokušaja. Pokušajte kasnije.");
        } else {
          triggerShake("Greška pri prijavi. Pokušajte ponovo.");
        }
      } else if (error.request) {
        // Request was made but no response received
        triggerShake("Server ne odgovara. Proverite internet konekciju.");
      } else {
        // Something else happened
        triggerShake("Došlo je do greške. Pokušajte ponovo.");
      }
      setLoading(false);
    }
  };

  const handle2FASubmit = async () => {
    if (twoFactorCode.length !== 6) { triggerShake("Unesite 6-cifreni kod"); return; }
    setLoading(true);
    setError("");
    try {
      const res = await authService.verify2FA(twoFactorEmail, twoFactorCode);

      login(res.data.token!, res.data.role!, res.data.firstName!, res.data.lastName!);
      navigate(res.data.role === "assistant" ? "/assistant" : "/dashboard", { replace: true });
    } catch {
      triggerShake("Pogrešan ili istekao kod");
      setLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen flex">
        { }
        {/* Enhanced left panel – modern, layered, animated */}
        {/* LEFT PANEL – fully modernised */}
        <div
          className="hidden lg:flex lg:w-[46%] flex-col justify-between relative overflow-hidden"
          style={{
            background: "radial-gradient(ellipse at 30% 40%, hsl(var(--primary-500)), hsl(var(--primary-700)) 50%, hsl(var(--primary-900)) 100%)",
          }}
        >
          {/* Animated gradient sweep */}
          <div
            className="absolute inset-0 opacity-30 animate-gradient-sweep pointer-events-none"
            style={{
              background: "linear-gradient(125deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0) 100%)",
              backgroundSize: "200% 100%",
            }}
          />

          {/* Grain texture overlay */}
          <div
            className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grain)'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Floating orbs with different animations */}
          <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary-400/20 blur-3xl animate-float-slow" />
          <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-primary-300/15 blur-2xl animate-float-reverse" />
          <div className="absolute top-1/3 left-1/4 w-72 h-72 rounded-full bg-primary-700/70 blur-2xl animate-pulse" />
          <div className="absolute bottom-20 right-20 w-48 h-48 rounded-full bg-primary-500/20 blur-3xl animate-float" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-primary-600/10 blur-3xl animate-spin-slow" />

          {/* Top brand – glass card with shadow */}
          <div className="relative z-10 flex items-center gap-3 p-8" style={{ animation: "var(--animate-fade-in-down)" }}>
            <div className="transition-all duration-300 hover:scale-105">
              <LogoMark size={38} />
            </div>
            <div>
              <p className="text-white font-bold text-xl tracking-tight drop-shadow-lg">Tapiz</p>
              <p className="text-white/40 text-xs font-medium">Fakultet tehničkih nauka, UNS</p>
            </div>
          </div>

          {/* Central illustration – glass container with outer glow and hover effect */}
          <div className="relative z-10 flex justify-center py-4" style={{ animation: "var(--animate-scale-in)", animationDelay: "150ms" }}>
            <div className="relative group">
              <div className="absolute inset-0 rounded-3xl bg-primary-400/20 blur-2xl scale-105 transition-all duration-500 group-hover:scale-110 group-hover:bg-primary-400/30" />
              <div className="relative bg-white/5 backdrop-blur-md p-6 rounded-3xl shadow-2xl border border-white/20 transition-all duration-300 group-hover:border-white/30">
                <DecorativeIllustration />
              </div>
            </div>
          </div>

          {/* Bottom area – feature pills, stats, testimonial */}
          <div className="relative z-10 p-8 space-y-5" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "300ms" }}>
            <p className="text-white text-2xl font-bold leading-tight drop-shadow">
              Evidencija prisustva<br />i poena — bez papira.
            </p>

            {/* Feature pills – interactive tags */}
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

            {/* Inline stats + animated progress */}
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

            {/* Mini stat cards – glassmorphic row */}
            <div className="flex flex-wrap gap-3 mt-3">
              {/* Card 1: Aktivni korisnici (original style) */}
              <div className="flex-1 min-w-32.5 p-3 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary-400/30 flex items-center justify-center text-white">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" fill="white" fillOpacity="0.8" />
                  </svg>
                </div>
                <div>
                  <p className="text-white/80 text-xs font-medium">Aktivni korisnici</p>
                  <p className="text-white text-sm font-semibold">+234 <span className="text-white/40 text-[10px]">ovog semestra</span></p>
                </div>
              </div>

              {/* Card 2: Ukupno poena */}
              <div className="flex-1 min-w-32.5 p-3 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary-400/30 flex items-center justify-center text-white">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L15 8.5L22 9.5L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9.5L9 8.5L12 2Z" fill="white" fillOpacity="0.8" stroke="white" strokeWidth="0.5" />
                  </svg>
                </div>
                <div>
                  <p className="text-white/80 text-xs font-medium">Ukupno poena</p>
                  <p className="text-white text-sm font-semibold">1,284 <span className="text-white/40 text-[10px]">(+12%)</span></p>
                </div>
              </div>

              {/* Card 3: Prisustvo danas */}
              <div className="flex-1 min-w-32.5 p-3 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary-400/30 flex items-center justify-center text-white">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19 4H18V2H16V4H8V2H6V4H5C3.89 4 3.01 4.9 3.01 6L3 20C3 21.1 3.89 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM19 20H5V10H19V20ZM19 8H5V6H19V8ZM7 12H12V17H7V12Z" fill="white" fillOpacity="0.8" />
                  </svg>
                </div>
                <div>
                  <p className="text-white/80 text-xs font-medium">Prosečno prisustvo</p>
                  <p className="text-white text-sm font-semibold">92% <span className="text-white/40 text-[10px]">(143/156)</span></p>
                </div>
              </div>
            </div>

            {/* Dot indicators + subtle glow */}
            <div className="flex gap-1.5 pt-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-700 ${i === 1 ? "bg-white w-4 shadow-glow" : "bg-gray-300"
                    }`}
                />
              ))}
            </div>
          </div>

          {/* Edge light reflections */}
          <div className="absolute top-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-white/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-white/10 to-transparent" />
        </div>
        { }
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-white">
          { }
          <div className="absolute top-6 right-6 z-10">
            <StatusBadge />
          </div>

          {!twoFactorPending && <div className="lg:hidden mb-8 text-center" style={{ animation: "var(--animate-fade-in-down)" }}>
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3">
              <LogoMark bgClassName="fill-primary-700/80" size={50} />

            </div>
            <p className="text-sm font-semibold text-gray-900">Tapiz</p>
            <p className="text-xs text-gray-400">Fakultet tehničkih nauka, UNS</p>
          </div>
          }
          <div className="w-full max-w-90" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>
            {!twoFactorPending ? (
              <>
                <div className="mb-8">
                  <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dobrodošli nazad</h1>
                  <p className="text-gray-400 mt-1 text-sm">Unesite vaše podatke za prijavu</p>
                </div>

                {import.meta.env.VITE_DEV_ENV === "true" && (
                  <div className="mb-4 flex items-start gap-2.5 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800" style={{ animation: "var(--animate-scale-in)" }}>
                    <div className="pt-0.5 shrink-0"><Alert size={15} className="text-amber-500" /></div>
                    <div>
                      <p className="font-semibold">Testno okruženje</p>
                      <p className="text-amber-700 text-xs mt-0.5">Ovo je razvojna verzija aplikacije.
                        Podaci nisu stvarni i slobodni ste da ih menjate bez uticaja na produkciju.</p>
                      <br />
                      <h3 className="font-medium">Test login</h3>
                      email: <span className="font-mono">assistant@example.com</span><br />
                      lozinka: <span className="font-mono">123456</span>
                    </div>

                  </div>
                )}

                <div className="space-y-4" style={shake ? { animation: "var(--animate-shake)" } : undefined}>
                  {error && (
                    <div className="mb-5 flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700" style={{ animation: "var(--animate-scale-in)" }}>
                      <div className="pt-0.5 shrink-0"><Alert size={15} /></div>
                      {error}
                    </div>
                  )}

                  <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "150ms" }}>
                    <p className="pb-1">Email adresa</p>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none"><Mail /></span>
                      <input type="email" className="input-field pl-10" placeholder="prezime.pr1.2026@uns.ac.rs"
                        value={email} onChange={(e) => { setEmail(e.target.value); if (error) setError(""); }}
                        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                        required autoComplete="email" />
                    </div>
                  </div>

                  <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}>
                    <p className="pb-1">Lozinka</p>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none"><LockIcon /></span>
                      <input type={showPw ? "text" : "password"} className="input-field pl-10 pr-10" placeholder="••••••••"
                        value={password} onChange={(e) => { setPassword(e.target.value); if (error) setError(""); }}
                        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                        required autoComplete="current-password" />
                      <button type="button" onClick={() => setShowPw((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
                        {showPw ? <EyeOff /> : <Eye />}
                      </button>
                    </div>
                  </div>

                  <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "290ms" }}>
                    <Button
                      variant="primary"
                      fullWidth
                      size="lg"
                      onClick={handleSubmit}
                      loading={loading}
                      icon={<LockIcon size={15} />}
                      iconRight={!loading ? <ArrowRight size={15} /> : undefined}
                    >
                      {loading ? "Prijavljivanje..." : "Prijava"}
                    </Button>
                  </div>
                </div>

                <p className="mt-6 text-center text-sm text-gray-400" style={{ animation: "var(--animate-fade-in)", animationDelay: "400ms" }}>
                  Nemate nalog?{" "}
                  <Link to="/register" className="font-semibold text-primary-700 hover:text-primary-800 transition-colors">Registrujte se</Link>
                </p>
              </>
            ) : (

              <>
                <div className="mb-8">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                    style={{ background: "linear-gradient(135deg, var(--color-primary-700), var(--color-primary-500))" }}>
                    <LockIcon size={20} className="text-white" />
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dvofaktorska provera</h1>
                  <p className="text-gray-400 mt-1 text-sm">
                    Poslali smo 6-cifreni kod na <strong className="text-gray-600">{twoFactorEmail}</strong>. Kod važi 15 minuta.
                  </p>
                </div>

                <div className="space-y-4" style={shake ? { animation: "var(--animate-shake)" } : undefined}>
                  {error && (
                    <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700" style={{ animation: "var(--animate-scale-in)" }}>
                      <div className="pt-0.5 shrink-0"><Alert size={15} /></div>
                      {error}
                    </div>
                  )}

                  <div>
                    <p className="pb-1">Verifikacioni kod</p>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      className="input-field text-center text-2xl font-mono tracking-[0.4em] letter-spacing-widest"
                      placeholder="000000"
                      value={twoFactorCode}
                      onChange={(e) => { setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6)); if (error) setError(""); }}
                      onKeyDown={(e) => e.key === "Enter" && handle2FASubmit()}
                      autoFocus
                    />
                  </div>

                  <Button
                    variant="primary"
                    fullWidth
                    size="lg"
                    onClick={handle2FASubmit}
                    loading={loading}
                    icon={<Check size={15} />}
                  >
                    {loading ? "Proveravanje..." : "Potvrdi kod"}
                  </Button>

                  <button
                    onClick={() => { setTwoFactorPending(false); setTwoFactorCode(""); setError(""); }}
                    className="w-full text-center text-sm text-gray-400 hover:text-gray-600 transition-colors mt-2"
                  >
                    ← Nazad na prijavu
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
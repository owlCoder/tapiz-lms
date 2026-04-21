// Login page with email/password form and system health badge.
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { LogoMark, DecorativeIllustration, Alert, Mail, EyeOff, Eye, ArrowRight, Check, LockIcon } from "../../components/icons";
import StatusBadge from "../../components/ui/feedback/StatusBadge";
import { Button } from "../../components/ui/forms/Button";
import { AxiosError } from "axios";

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
        <div
          className="hidden lg:flex lg:w-[46%] flex-col justify-between p-10 relative overflow-hidden"
          style={{ background: "linear-gradient(145deg, var(--color-primary-900) 0%, var(--color-primary-700) 60%, var(--color-primary-500) 100%)" }}
        >
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }} />
          <div className="relative z-10 flex items-center gap-3" style={{ animation: "var(--animate-fade-in-down)" }}>
            <LogoMark />
            <div>
              <p className="text-white font-semibold text-sm leading-tight">Tapiz</p>
              <p className="text-white/50 text-xs">FTN · UNS</p>
            </div>
          </div>
          <div className="relative z-10 flex justify-center" style={{ animation: "var(--animate-scale-in)", animationDelay: "150ms" }}>
            <DecorativeIllustration />
          </div>
          <div className="relative z-10" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "300ms" }}>
            <p className="text-white text-xl font-semibold leading-snug mb-2">Evidencija prisustva<br />i poena — bez papira.</p>
            <p className="text-white/50 text-sm leading-relaxed">QR skeniranje · Bodovne tabele · Statistike u realnom vremenu</p>
          </div>
          <div className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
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
                      <br/>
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
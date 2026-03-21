import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../services/authService";
import { useAuth } from "../contexts/AuthContext";
import {
  LogoMark,
  DecorativeIllustration,
  MailIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  ArrowRightIcon,
  SpinnerIcon,
  AlertIcon,
} from "../components/icons";

export default function LoginPage() {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [shake, setShake]       = useState(false);
  const { login }               = useAuth();
  const navigate                = useNavigate();
  const [error, setError]       = useState("");

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authService.login(email, password);
      login(res.data.token, res.data.role, res.data.firstName, res.data.lastName);
      navigate(res.data.role === "assistant" ? "/assistant" : "/dashboard", { replace: true });
    } catch {
      setError("Pogrešan email ili lozinka");
      setShake(true);
      setTimeout(() => setShake(false), 450);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div
        className="hidden lg:flex lg:w-[46%] flex-col justify-between p-10 relative overflow-hidden"
        style={{
          background:
            "linear-gradient(145deg, var(--color-primary-900) 0%, var(--color-primary-700) 60%, var(--color-primary-500) 100%)",
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          }}
        />
        {/* Logo — fade in down */}
        <div className="relative z-10 flex items-center gap-3" style={{ animation: "var(--animate-fade-in-down)" }}>
          <LogoMark />
          <div>
            <p className="text-white font-semibold text-sm leading-tight">Evidencija Prisustva</p>
            <p className="text-white/50 text-xs">FTN · UNS</p>
          </div>
        </div>

        {/* Illustration — scale in with delay */}
        <div
          className="relative z-10 flex justify-center"
          style={{ animation: "var(--animate-scale-in)", animationDelay: "150ms" }}
        >
          <DecorativeIllustration />
        </div>

        {/* Tagline — fade in up with delay */}
        <div
          className="relative z-10"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: "300ms" }}
        >
          <p className="text-white text-xl font-semibold leading-snug mb-2">
            Praćenje prisustva
            <br />
            bez papira.
          </p>
          <p className="text-white/50 text-sm leading-relaxed">
            QR skeniranje · Statistike u realnom vremenu · Evidencija po terminu
          </p>
        </div>

        <div className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />
        <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-white">
        {/* Mobile logo */}
        <div
          className="lg:hidden mb-8 text-center"
          style={{ animation: "var(--animate-fade-in-down)" }}
        >
          <div
            className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3"
            style={{
              background: "linear-gradient(135deg, var(--color-primary-700), var(--color-primary-500))",
            }}
          >
            <LogoMark />
          </div>
          <p className="text-sm font-semibold text-gray-900">Evidencija Prisustva</p>
          <p className="text-xs text-gray-400">Fakultet tehnickih nauka, UNS</p>
        </div>

        {/* Form card */}
        <div
          className="w-full max-w-90"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}
        >
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dobrodošli nazad</h1>
            <p className="text-gray-400 mt-1 text-sm">Unesite vaše podatke za prijavu</p>
          </div>

          <div
            className="space-y-4"
            style={shake ? { animation: "var(--animate-shake)" } : undefined}
          >
            {error && (
              <div
                className="mb-5 flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700"
                style={{ animation: "var(--animate-scale-in)" }}
              >
                <div className="pt-0.5"><AlertIcon /></div>
                {error}
              </div>
            )}

            <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "150ms" }}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email adresa</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <MailIcon />
                </span>
                <input
                  type="email"
                  className="input-field pl-10"
                  placeholder="prezime.pr.1.2026@uns.ac.rs"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (error) setError(""); }}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Lozinka</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <LockIcon />
                </span>
                <input
                  type={showPw ? "text" : "password"}
                  className="input-field pl-10 pr-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (error) setError(""); }}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  tabIndex={-1}
                >
                  {showPw ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "290ms" }}>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="btn-primary w-full py-2.5 mt-2 gap-2 text-sm"
              >
                {loading ? (
                  <>
                    <SpinnerIcon /> Prijavljivanje...
                  </>
                ) : (
                  <>
                    <span>Prijava</span>
                    <ArrowRightIcon />
                  </>
                )}
              </button>
            </div>
          </div>

          <p
            className="mt-6 text-center text-sm text-gray-400"
            style={{ animation: "var(--animate-fade-in)", animationDelay: "400ms" }}
          >
            Nemate nalog?{" "}
            <Link
              to="/register"
              className="font-semibold text-primary-700 hover:text-primary-800 transition-colors"
            >
              Registrujte se
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

// pages/auth/ForgotPasswordPage.tsx
// Form for requesting a password reset link, with a tapiz-themed icon captcha.
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { authService } from "../../services/authService";
import { LogoMark, Mail, ArrowLeft, ArrowRight, CheckCircle, Alert } from "../../components/icons";
import { Button } from "../../components/ui/forms/Button";

// ─── Tapiz-themed captcha ──────────────────────────────────────────────────
type CaptchaIcon = {
  id: string;
  label: string;
  emoji: string;
  svg: JSX.Element;
};

const ALL_ICONS: CaptchaIcon[] = [
  {
    id: "pencil",
    label: "Olovka",
    emoji: "✏️",
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    ),
  },
  {
    id: "book",
    label: "Knjiga",
    emoji: "📚",
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
  },
  {
    id: "graduation",
    label: "Diploma",
    emoji: "🎓",
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    ),
  },
  {
    id: "calendar",
    label: "Kalendar",
    emoji: "📅",
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
  {
    id: "chart",
    label: "Grafikon",
    emoji: "📊",
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
        <line x1="2" y1="20" x2="22" y2="20" />
      </svg>
    ),
  },
  {
    id: "clipboard",
    label: "Tabla",
    emoji: "📋",
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
        <line x1="9" y1="12" x2="15" y2="12" />
        <line x1="9" y1="16" x2="15" y2="16" />
      </svg>
    ),
  },
];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildCaptcha() {
  const shuffled = shuffle(ALL_ICONS);
  const target = shuffled[0];
  const displayed = shuffle(shuffled.slice(0, 4));
  return { target, displayed };
}

interface CaptchaProps {
  onVerified: () => void;
}

function TapizCaptcha({ onVerified }: CaptchaProps) {
  const [challenge, setChallenge] = useState(() => buildCaptcha());
  const [selected, setSelected] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [wrongAnim, setWrongAnim] = useState(false);

  const handleSelect = (id: string) => {
    if (verified) return;
    setSelected(id);
    if (id === challenge.target.id) {
      setVerified(true);
      onVerified();
    } else {
      setWrongAnim(true);
      setTimeout(() => {
        setWrongAnim(false);
        setSelected(null);
        setChallenge(buildCaptcha());
      }, 700);
    }
  };

  return (
    <div
      className="rounded-xl border border-gray-200 bg-gray-50 p-4"
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: "260ms" }}
    >
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
        Provera sigurnosti
      </p>
      {verified ? (
        <div className="flex items-center gap-2 py-2 text-green-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <span className="text-sm font-medium">Verifikacija uspešna</span>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-700 mb-3">
            Izaberite:{" "}
            <span className="font-bold text-primary-700">
              {challenge.target.emoji} {challenge.target.label}
            </span>
          </p>
          <div
            className={`grid grid-cols-4 gap-2 ${wrongAnim ? "shake-captcha" : ""}`}
            style={wrongAnim ? { animation: "var(--animate-shake)" } : undefined}
          >
            {challenge.displayed.map((icon) => {
              const isSelected = selected === icon.id;
              const isWrong = isSelected && !verified;
              return (
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => handleSelect(icon.id)}
                  className={`
                    flex flex-col items-center justify-center gap-1 rounded-lg border-2 p-3 transition-all duration-150 cursor-pointer
                    ${isWrong
                      ? "border-red-400 bg-red-50 text-red-500"
                      : "border-gray-200 bg-white text-gray-600 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700"
                    }
                  `}
                >
                  {icon.svg}
                  <span className="text-[10px] font-medium leading-none text-center">{icon.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            Tapiz sistem verifikacije — odaberite tačnu ikonu
          </p>
        </>
      )}
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [captchaPassed, setCaptchaPassed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!captchaPassed) return;
    if (!email.trim()) { setError("Unesite email adresu."); return; }
    setLoading(true);
    setError("");
    try {
      await authService.requestPasswordReset(email.trim().toLowerCase());
      setSuccess(true);
    } catch {
      setError("Greška pri slanju zahteva. Proverite email i pokušajte ponovo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel — matches LoginPage */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[40%] bg-primary-700 flex-col items-center justify-center px-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "radial-gradient(circle at 30% 20%, #fff 1px, transparent 1px), radial-gradient(circle at 70% 80%, #fff 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
        <div style={{ animation: "var(--animate-fade-in-down)" }} className="text-center">
          <LogoMark bgClassName="fill-white/20" size={64} />
          <h2 className="text-3xl font-bold text-white mt-6">Tapiz</h2>
          <p className="text-primary-200 mt-2 text-sm">Fakultet tehničkih nauka, UNS</p>
        </div>
        <p className="absolute bottom-8 text-primary-300 text-xs">© {new Date().getFullYear()} Tapiz platforma</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-white">
        <div className="w-full max-w-90" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>

          {success ? (
            <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 mb-4">
                <CheckCircle size={28} className="text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Proverite email</h2>
              <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
                Ukoliko nalog postoji, poslaćemo vam link za resetovanje lozinke na <span className="font-medium text-gray-700">{email}</span>.
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800 transition-colors"
              >
                <ArrowLeft size={14} /> Nazad na prijavu
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <Link to="/login" className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-primary-700 transition-colors mb-4">
                  <ArrowLeft size={14} /> Nazad na prijavu
                </Link>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Zaboravili ste lozinku?</h1>
                <p className="text-gray-400 mt-1 text-sm">
                  Unesite vaš email i poslaćemo vam link za resetovanje.
                </p>
              </div>

              <div className="space-y-4">
                {error && (
                  <div
                    className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700"
                    style={{ animation: "var(--animate-scale-in)" }}
                  >
                    <div className="pt-0.5 shrink-0"><Alert size={15} /></div>
                    {error}
                  </div>
                )}

                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "150ms" }}>
                  <p className="pb-1">Email adresa</p>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
                      <Mail />
                    </span>
                    <input
                      type="email"
                      className="input-field pl-10"
                      placeholder="prezime.pr1.2026@uns.ac.rs"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setError(""); }}
                      onKeyDown={(e) => e.key === "Enter" && captchaPassed && handleSubmit()}
                      autoComplete="email"
                    />
                  </div>
                </div>

                <TapizCaptcha onVerified={() => setCaptchaPassed(true)} />

                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "320ms" }}>
                  <Button
                    variant="primary"
                    fullWidth
                    size="lg"
                    onClick={handleSubmit}
                    loading={loading}
                    icon={<Mail size={15} />}
                    iconRight={!loading ? <ArrowRight size={15} /> : undefined}
                    disabled={!captchaPassed}
                  >
                    {loading ? "Slanje..." : "Pošalji link za resetovanje"}
                  </Button>
                  {!captchaPassed && (
                    <p className="text-center text-xs text-gray-400 mt-2">
                      Završite verifikaciju pre slanja
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// pages/auth/ForgotPasswordPage.tsx
import { useState } from "react";
import { Link } from "react-router-dom";
import { authService } from "../../services/authService";
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Alert,
  Edit,          // pencil icon
  Book,          // book icon
  Trophy,        // graduation cap substitute (or create GraduationCap)
  Calendar,      // calendar icon
  BarChart,      // chart icon
  Clipboard,     // clipboard icon
} from "../../components/icons";
import { Button } from "../../components/ui/forms/Button";
import LoginLeftPanel from "../../components/auth/login/LoginLeftPanel";

// ─── Tapiz-themed captcha using imported icons ─────────────────────────────
type CaptchaIcon = {
  id: string;
  label: string;
  icon: React.ReactNode;
};

const ALL_ICONS: CaptchaIcon[] = [
  {
    id: "pencil",
    label: "Olovka",
    icon: <Edit size={28}  className="w-7 h-7" />,
  },
  {
    id: "book",
    label: "Knjiga",
    icon: <Book size={28}  className="w-7 h-7" />,
  },
  {
    id: "graduation",
    label: "Trofej",
    icon: <Trophy size={28}  className="w-7 h-7" />,
  },
  {
    id: "calendar",
    label: "Kalendar",
    icon: <Calendar size={28}  className="w-7 h-7" />,
  },
  {
    id: "chart",
    label: "Grafikon",
    icon: <BarChart size={28}  className="w-7 h-7" />,
  },
  {
    id: "clipboard",
    label: "Tabla",
    icon: <Clipboard size={28}  className="w-7 h-7" />,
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
          <CheckCircle size={20} />
          <span className="text-sm font-medium">Verifikacija uspešna</span>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-700 mb-3">
            Izaberite:{" "}
            <span className="font-bold text-primary-700">
              {challenge.target.label}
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
                  <div className="text-current">{icon.icon}</div>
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
    if (!email.trim()) {
      setError("Unesite email adresu.");
      return;
    }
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
      <LoginLeftPanel />

      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-white">
        <div
          className="w-full max-w-90"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}
        >
          {success ? (
            <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 mb-4">
                <CheckCircle size={28} className="text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Proverite email</h2>
              <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
                Ukoliko nalog postoji, poslaćemo vam link za resetovanje lozinke na{" "}
                <span className="font-medium text-gray-700">{email}</span>.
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
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-primary-700 transition-colors mb-4"
                >
                  <ArrowLeft size={14} /> Nazad na prijavu
                </Link>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                  Zaboravili ste lozinku?
                </h1>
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
                    <Alert size={15} className="shrink-0 mt-0.5" />
                    {error}
                  </div>
                )}

                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "150ms" }}>
                  <p className="pb-1">Email adresa</p>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
                      <Mail size={16} />
                    </span>
                    <input
                      type="email"
                      className="input-field pl-10"
                      placeholder="prezime.pr1.2026@uns.ac.rs"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError("");
                      }}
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
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
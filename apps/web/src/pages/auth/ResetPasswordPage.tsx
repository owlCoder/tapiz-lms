// pages/auth/ResetPasswordPage.tsx
// Reads ?token= from URL, shows a new-password form, and calls confirmPasswordReset.
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authService } from "../../services/authService";
import { LogoMark, LockIcon, Eye, EyeOff, ArrowLeft, ArrowRight, CheckCircle, Alert } from "../../components/icons";
import { Button } from "../../components/ui/forms/Button";

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const colors = ["bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-green-400"];
  const labels = ["Slaba", "Osrednja", "Dobra", "Jaka"];

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${i < score ? colors[score - 1] : "bg-gray-200"}`}
          />
        ))}
      </div>
      <p className="text-xs text-gray-400 mt-1">{score > 0 ? labels[score - 1] : ""} lozinka</p>
    </div>
  );
}

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!token) { setError("Token za resetovanje nije pronađen u URL-u."); return; }
    if (newPassword.length < 6) { setError("Lozinka mora imati najmanje 6 karaktera."); return; }
    if (newPassword !== confirmPassword) { setError("Lozinke se ne poklapaju."); return; }
    setLoading(true);
    setError("");
    try {
      await authService.confirmPasswordReset(token, newPassword);
      setSuccess(true);
    } catch {
      setError("Link je istekao ili je neispravan. Zatražite novi link za resetovanje.");
    } finally {
      setLoading(false);
    }
  };

  const noToken = !token;

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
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
              <h2 className="text-xl font-bold text-gray-900">Lozinka promenjena!</h2>
              <p className="text-gray-400 text-sm mt-2">
                Vaša lozinka je uspešno resetovana. Sada se možete prijaviti sa novom lozinkom.
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800 transition-colors"
              >
                <ArrowLeft size={14} /> Idi na prijavu
              </Link>
            </div>
          ) : noToken ? (
            <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-100 mb-4">
                <Alert size={28} className="text-red-500" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Neispravan link</h2>
              <p className="text-gray-400 text-sm mt-2">
                Link za resetovanje lozinke je neispravan ili je istekao.
              </p>
              <Link
                to="/forgot-password"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800 transition-colors"
              >
                Zatražite novi link <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <Link to="/login" className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-primary-700 transition-colors mb-4">
                  <ArrowLeft size={14} /> Nazad na prijavu
                </Link>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Nova lozinka</h1>
                <p className="text-gray-400 mt-1 text-sm">Unesite i potvrdite vašu novu lozinku.</p>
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

                {/* New password */}
                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "150ms" }}>
                  <p className="pb-1">Nova lozinka</p>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
                      <LockIcon />
                    </span>
                    <input
                      type={showNew ? "text" : "password"}
                      className="input-field pl-10 pr-10"
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => { setNewPassword(e.target.value); setError(""); }}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      tabIndex={-1}
                    >
                      {showNew ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                  <PasswordStrength password={newPassword} />
                </div>

                {/* Confirm password */}
                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}>
                  <p className="pb-1">Potvrdi lozinku</p>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
                      <LockIcon />
                    </span>
                    <input
                      type={showConfirm ? "text" : "password"}
                      className="input-field pl-10 pr-10"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
                      onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      tabIndex={-1}
                    >
                      {showConfirm ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-xs text-red-500 mt-1">Lozinke se ne poklapaju</p>
                  )}
                  {confirmPassword && newPassword === confirmPassword && (
                    <p className="text-xs text-green-600 mt-1">✓ Lozinke se poklapaju</p>
                  )}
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
                    {loading ? "Čuvanje..." : "Sačuvaj novu lozinku"}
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

import { useNamespace } from '../../i18n/useNamespace';
import { useState } from "react";
import { Link } from "react-router-dom";

import { authService } from "../../services/authService";
import { Mail, ArrowLeft, ArrowRight, CheckCircle, Alert } from "../../shared/components/icons";
import { Button } from "../../shared/components/ui/forms/Button";
import LoginLeftPanel from "../../features/auth/components/login/LoginLeftPanel";
import { TapizCaptcha } from "../../features/auth/components/TapizCaptcha";

export default function ForgotPasswordPage() {
  const { t } = useNamespace('auth');
  const [email, setEmail] = useState("");
  const [captchaPassed, setCaptchaPassed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!captchaPassed) return;
    if (!email.trim()) {
      setError(t("auth.forgotPassword.errors.emptyEmail"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      await authService.requestPasswordReset(email.trim().toLowerCase());
      setSuccess(true);
    } catch {
      setError(t("auth.forgotPassword.errors.sendError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <LoginLeftPanel />

      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12" style={{ background: "var(--color-ink-100)" }}>
        <div
          className="w-full max-w-90"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}
        >
          {success ? (
            <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
              <div className="inline-flex items-center justify-center rounded-full mb-4">
                <CheckCircle size={48} className="text-green-700" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">{t("auth.forgotPassword.success.title")}</h2>
              <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
                {t("auth.forgotPassword.success.message", { email })}
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800 transition-colors"
              >
                <ArrowLeft size={14} /> {t("common.backToLogin")}
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-primary-700 transition-colors mb-4"
                >
                  <ArrowLeft size={14} /> {t("common.backToLogin")}
                </Link>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                  {t("auth.forgotPassword.headline")}
                </h1>
                <p className="text-gray-400 mt-1 text-sm">
                  {t("auth.forgotPassword.description")}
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
                  <p className="pb-1">{t("auth.forgotPassword.emailLabel")}</p>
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
                    {loading ? t("auth.forgotPassword.sending") : t("auth.forgotPassword.submit")}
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
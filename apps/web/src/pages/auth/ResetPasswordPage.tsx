import { useNamespace } from '../../i18n/useNamespace';
// pages/auth/ResetPasswordPage.tsx
// Reads ?token= from URL, shows a new-password form, and calls confirmPasswordReset.
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { authService } from "../../services/authService";
import { LockIcon, Eye, EyeOff, ArrowLeft, ArrowRight, CheckCircle, Alert } from "../../shared/components/icons";
import { Button } from "../../shared/components/ui/forms/Button";
import LoginLeftPanel from "../../features/auth/components/login/LoginLeftPanel";
import { PasswordStrength } from "../../helpers/resetPasswordHelper";

export default function ResetPasswordPage() {
  const { t } = useNamespace('auth');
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
    if (!token) { setError(t("auth.resetPassword.errors.noToken")); return; }
    if (newPassword.length < 6) { setError(t("auth.resetPassword.errors.minLength")); return; }
    if (newPassword !== confirmPassword) { setError(t("auth.resetPassword.errors.noMatch")); return; }
    setLoading(true);
    setError("");
    try {
      await authService.confirmPasswordReset(token, newPassword);
      setSuccess(true);
    } catch {
      setError(t("auth.resetPassword.errors.invalidLink"));
    } finally {
      setLoading(false);
    }
  };

  const noToken = !token;

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <LoginLeftPanel />

      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-white">
        <div className="w-full max-w-90" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>

          {success ? (
            <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 mb-4">
                <CheckCircle size={28} className="text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">{t("auth.resetPassword.success.title")}</h2>
              <p className="text-gray-400 text-sm mt-2">
                {t("auth.resetPassword.success.message")}
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800 transition-colors"
              >
                <ArrowLeft size={14} /> {t("auth.resetPassword.success.goToLogin")}
              </Link>
            </div>
          ) : noToken ? (
            <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-100 mb-4">
                <Alert size={28} className="text-red-500" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">{t("auth.resetPassword.invalidLink.title")}</h2>
              <p className="text-gray-400 text-sm mt-2">
                {t("auth.resetPassword.invalidLink.message")}
              </p>
              <Link
                to="/forgot-password"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800 transition-colors"
              >
                {t("auth.resetPassword.invalidLink.requestNew")} <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <Link to="/login" className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-primary-700 transition-colors mb-4">
                  <ArrowLeft size={14} /> {t("common.backToLogin")}
                </Link>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("auth.resetPassword.headline")}</h1>
                <p className="text-gray-400 mt-1 text-sm">{t("auth.resetPassword.description")}</p>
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
                  <p className="pb-1">{t("auth.resetPassword.newPassword")}</p>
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
                  <p className="pb-1">{t("auth.resetPassword.confirmPassword")}</p>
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
                    <p className="text-xs text-red-500 mt-1">{t("auth.resetPassword.noMatch")}</p>
                  )}
                  {confirmPassword && newPassword === confirmPassword && (
                    <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><CheckCircle size={12} /> {t("auth.resetPassword.match")}</p>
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
                    {loading ? t("auth.resetPassword.saving") : t("auth.resetPassword.submit")}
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

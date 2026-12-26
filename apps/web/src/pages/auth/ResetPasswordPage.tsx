import { useNamespace } from '../../i18n/useNamespace';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authService } from "@tapizlabs/sdk/auth";
import { Lock, Eye, EyeOff, ArrowLeft, ArrowRight, CheckCircle, Info } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { resetPasswordSchema, type ResetPasswordFields } from "../../features/auth";
import { AuthLayout } from "../../features/auth/components/layout/AuthLayout";
import { PasswordStrength } from "../../helpers/resetPasswordHelper";

export default function ResetPasswordPage() {
  const { t } = useNamespace('auth');
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const { register, handleSubmit, watch, formState: { isSubmitting } } = useForm<ResetPasswordFields>({
    resolver: zodResolver(resetPasswordSchema),
  });

  // eslint-disable-next-line react-hooks/incompatible-library
  const newPassword = watch("newPassword", "");
  const confirmPassword = watch("confirmPassword", "");

  const onValid = async (data: ResetPasswordFields) => {
    if (!token) { setError(t("resetPassword.errors.noToken")); return; }
    setError("");
    try {
      await authService.confirmPasswordReset(token, data.newPassword);
      setSuccess(true);
    } catch {
      setError(t("resetPassword.errors.invalidLink"));
    }
  };

  const noToken = !token;

  return (
    <AuthLayout>
          {success ? (
            <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
              <div className="auth-badge is-good mx-auto mb-4">
                <CheckCircle size={28} />
              </div>
              <h2 className="auth-title">{t("resetPassword.success.title")}</h2>
              <p className="text-txt-3 text-sm mt-2">
                {t("resetPassword.success.message")}
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-300 hover:text-primary-400 transition-colors"
              >
                <ArrowLeft size={14} /> {t("resetPassword.success.goToLogin")}
              </Link>
            </div>
          ) : noToken ? (
            <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
              <div className="auth-badge is-warn mx-auto mb-4">
                <Info size={28} />
              </div>
              <h2 className="auth-title">{t("resetPassword.invalidLink.title")}</h2>
              <p className="text-txt-3 text-sm mt-2">
                {t("resetPassword.invalidLink.message")}
              </p>
              <Link
                to="/forgot-password"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-300 hover:text-primary-400 transition-colors"
              >
                {t("resetPassword.invalidLink.requestNew")} <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <Link to="/login" className="inline-flex items-center gap-1 text-sm text-txt-3 hover:text-primary-300 transition-colors mb-4">
                  <ArrowLeft size={14} /> {t("common.backToLogin")}
                </Link>
                <h1 className="auth-title">{t("resetPassword.headline")}</h1>
                <p className="text-txt-3 mt-1.5 text-sm">{t("resetPassword.description")}</p>
              </div>

              <div className="space-y-4">
                <FormError message={error} />

                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "150ms" }}>
                  <label htmlFor="reset-new" className="auth-label">{t("resetPassword.newPassword")}</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none [&>svg]:size-4">
                      <Lock />
                    </span>
                    <input
                      type={showNew ? "text" : "password"}
                      className="input-field pl-10 pr-10"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      id="reset-new"
                      {...register("newPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-4 hover:text-txt-2 transition-colors [&>svg]:size-4"
                      aria-pressed={showNew}
                      aria-label={showNew ? t("login.hidePassword") : t("login.showPassword")}
                    >
                      {showNew ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                  <PasswordStrength password={newPassword} />
                </div>

                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}>
                  <label htmlFor="reset-confirm" className="auth-label">{t("resetPassword.confirmPassword")}</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none [&>svg]:size-4">
                      <Lock />
                    </span>
                    <input
                      type={showConfirm ? "text" : "password"}
                      className="input-field pl-10 pr-10"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      id="reset-confirm"
                      {...register("confirmPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-4 hover:text-txt-2 transition-colors [&>svg]:size-4"
                      aria-pressed={showConfirm}
                      aria-label={showConfirm ? t("login.hidePassword") : t("login.showPassword")}
                    >
                      {showConfirm ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                  {confirmPassword && newPassword !== confirmPassword && (
                    <FormError className="mt-1" message={t("resetPassword.noMatch")} />
                  )}
                  {confirmPassword && newPassword === confirmPassword && (
                    <p className="text-xs text-good mt-1 flex items-center gap-1"><CheckCircle size={12} /> {t("resetPassword.match")}</p>
                  )}
                </div>

                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "290ms" }}>
                  <Button
                    variant="primary"
                    fullWidth
                    size="lg"
                    onClick={handleSubmit(onValid)}
                    loading={isSubmitting}
                    icon={<Lock size={15} />}
                    iconRight={!isSubmitting ? <ArrowRight size={15} /> : undefined}
                  >
                    {isSubmitting ? t("resetPassword.saving") : t("resetPassword.submit")}
                  </Button>
                </div>
              </div>
            </>
          )}
    </AuthLayout>
  );
}

import { useNamespace } from '../../i18n/useNamespace';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { authService } from "../../services/authService";
import { Mail, ArrowLeft, ArrowRight, CheckCircle, Alert } from "../../shared/components/icons";
import { Button } from "../../shared/components/ui/forms/Button";
import LoginLeftPanel from "../../features/auth/components/login/LoginLeftPanel";
import { TapizCaptcha } from "../../features/auth/components/TapizCaptcha";
import { forgotPasswordSchema, type ForgotPasswordFields } from "../../features/auth/schemas/authSchemas";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const { t } = useNamespace('auth');
  const [captchaPassed, setCaptchaPassed] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const { register, handleSubmit, getValues, formState: { isSubmitting } } = useForm<ForgotPasswordFields>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onValid = async (data: ForgotPasswordFields) => {
    if (!captchaPassed) return;
    setError("");
    try {
      await authService.requestPasswordReset(data.email.trim().toLowerCase());
      setSuccess(true);
    } catch {
      setError(t("forgotPassword.errors.sendError"));
    }
  };

  return (
    <div className="min-h-screen flex">
      <LoginLeftPanel />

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
              <h2 className="text-xl font-bold text-gray-900">{t("forgotPassword.success.title")}</h2>
              <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
                {t("forgotPassword.success.message", { email: getValues("email") })}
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
                  {t("forgotPassword.headline")}
                </h1>
                <p className="text-gray-400 mt-1 text-sm">
                  {t("forgotPassword.description")}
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
                  <p className="pb-1">{t("forgotPassword.emailLabel")}</p>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
                      <Mail size={16} />
                    </span>
                    <input
                      type="email"
                      className="input-field pl-10"
                      placeholder="prezime.pr1.2026@uns.ac.rs"
                      autoComplete="email"
                      {...register("email")}
                    />
                  </div>
                </div>

                <TapizCaptcha onVerified={() => setCaptchaPassed(true)} />

                <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "320ms" }}>
                  <Button
                    variant="primary"
                    fullWidth
                    size="lg"
                    onClick={handleSubmit(onValid)}
                    loading={isSubmitting}
                    icon={<Mail size={15} />}
                    iconRight={!isSubmitting ? <ArrowRight size={15} /> : undefined}
                    disabled={!captchaPassed}
                  >
                    {isSubmitting ? t("forgotPassword.sending") : t("forgotPassword.submit")}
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

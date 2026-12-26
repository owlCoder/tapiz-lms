import { useNamespace } from '../../i18n/useNamespace';
import "../../css/auth-page.css";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { authService } from "@tapizlabs/sdk/auth";
import { Mail, ArrowLeft, ArrowRight, CheckCircle } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { LoginLeftPanel, TapizCaptcha, forgotPasswordSchema, type ForgotPasswordFields } from "../../features/auth";
import { PoweredBy } from "../../shared/components/ui/PoweredBy";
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
    <div className="auth-page lp-page">
      <LoginLeftPanel />

      <div className="auth-page-content flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-90 animate-fade-in-up [animation-delay:100ms]">
          {success ? (
            <div className="text-center animate-scale-in">
              <div className="auth-badge is-good mx-auto mb-4">
                <CheckCircle size={28} />
              </div>
              <h2 className="font-editorial text-xl text-txt-1">{t("forgotPassword.success.title")}</h2>
              <p className="text-txt-3 text-sm mt-2 max-w-xs mx-auto">
                {t("forgotPassword.success.message", { email: getValues("email") })}
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-300 hover:text-primary-400 transition-colors"
              >
                <ArrowLeft size={14} /> {t("common.backToLogin")}
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 text-sm text-txt-3 hover:text-primary-300 transition-colors mb-4"
                >
                  <ArrowLeft size={14} /> {t("common.backToLogin")}
                </Link>
                <h1 className="font-editorial text-3xl text-txt-1">
                  {t("forgotPassword.headline")}
                </h1>
                <p className="text-txt-3 mt-1.5 text-sm">
                  {t("forgotPassword.description")}
                </p>
              </div>

              <div className="space-y-4">
                <FormError message={error} />

                <div className="animate-fade-in-up [animation-delay:150ms]">
                  <p className="pb-1">{t("forgotPassword.emailLabel")}</p>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none">
                      <Mail size={16} />
                    </span>
                    <input
                      type="email"
                      className="input-field pl-10"
                      placeholder={t("forgotPassword.emailPlaceholder")}
                      autoComplete="email"
                      {...register("email")}
                    />
                  </div>
                </div>

                <TapizCaptcha onVerified={() => setCaptchaPassed(true)} />

                <div className="animate-fade-in-up [animation-delay:320ms]">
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
        <div className="mt-8 text-xs text-txt-2 lg:hidden">
          <PoweredBy />
        </div>
      </div>
    </div>
  );
}

import { useNamespace } from '../../i18n/useNamespace';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { authService } from "@tapizlabs/sdk/auth";
import { Mail, ArrowLeft, CheckCircle, Key, Lock } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { AuthField, AuthHeading, AuthLayout, forgotPasswordSchema, type ForgotPasswordFields } from "../../features/auth";
import { BotCheck, useBotCheck } from "../../features/auth/bot-check";
import { getApiErrorCode, useApiError } from "../../shared/hooks/useApiError";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const { t } = useNamespace('auth');
  const botCheck = useBotCheck();
  const { resolveApiError } = useApiError();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const { register, handleSubmit, getValues, formState: { isSubmitting, errors } } = useForm<ForgotPasswordFields>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onValid = async (data: ForgotPasswordFields) => {
    setError("");
    try {
      await authService.requestPasswordReset(data.email.trim().toLowerCase(), await botCheck.solution());
      setSuccess(true);
    } catch (err) {
      botCheck.renew();
      const fallback = t("forgotPassword.errors.sendError");
      setError(getApiErrorCode(err) === "BOT_CHECK_FAILED" ? resolveApiError(err, fallback) : fallback);
    }
  };

  return (
    <AuthLayout>
      {success ? (
        <div className="text-center animate-scale-in" role="status">
          <div className="auth-badge is-good mx-auto mb-4">
            <CheckCircle size={28} />
          </div>
          <h1 className="auth-title">{t("forgotPassword.success.title")}</h1>
          <p className="auth-subtitle mx-auto max-w-xs">{t("forgotPassword.success.message", { email: getValues("email") })}</p>
          <Link to="/login" className="auth-textlink mt-6">
            <ArrowLeft size={14} /> {t("common.backToLogin")}
          </Link>
        </div>
      ) : (
        <>
          <AuthHeading icon={<Key size={22} />} title={t("forgotPassword.headline")} subtitle={t("forgotPassword.description")} />

          <form className="space-y-4" onSubmit={handleSubmit(onValid)} noValidate>
            <FormError message={error} />
            <AuthField
              id="forgot-email"
              label={t("forgotPassword.emailLabel")}
              icon={<Mail size={18} />}
              footer={<FormError className="mt-1" message={errors.email?.message ? t("forgotPassword.errors.invalidEmail") : ""} />}
            >
              <input id="forgot-email" type="email" className="input-field" autoComplete="email" placeholder={t("forgotPassword.emailPlaceholder")} aria-invalid={Boolean(errors.email)} {...register("email")} />
            </AuthField>

            <BotCheck status={botCheck.status} onRetry={botCheck.renew} />

            <Button type="submit" variant="primary" fullWidth size="lg" loading={isSubmitting} icon={<Mail size={16} />}>
              {isSubmitting ? t("forgotPassword.sending") : t("forgotPassword.submit")}
            </Button>
          </form>

          <p className="auth-switch">
            <Link to="/login" className="auth-textlink"><Lock size={15} />{t("common.backToLogin")}</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}

import { useNamespace } from '../../i18n/useNamespace';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authService } from "@tapizlabs/sdk/auth";
import { Lock, ArrowLeft, ArrowRight, CheckCircle, Info } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { AuthHeading, AuthLayout, PasswordField, PasswordMatch, PasswordStrength, resetPasswordSchema, type ResetPasswordFields } from "../../features/auth";

export default function ResetPasswordPage() {
  const { t } = useNamespace('auth');
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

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
            <div className="text-center animate-scale-in" role="status">
              <div className="auth-badge is-good mx-auto mb-4">
                <CheckCircle size={28} />
              </div>
              <h1 className="auth-title">{t("resetPassword.success.title")}</h1>
              <p className="auth-subtitle mx-auto max-w-xs">
                {t("resetPassword.success.message")}
              </p>
              <Link
                to="/login"
                className="auth-textlink mt-6"
              >
                <ArrowLeft size={14} /> {t("resetPassword.success.goToLogin")}
              </Link>
            </div>
          ) : noToken ? (
            <div className="text-center animate-scale-in" role="status">
              <div className="auth-badge is-warn mx-auto mb-4">
                <Info size={28} />
              </div>
              <h1 className="auth-title">{t("resetPassword.invalidLink.title")}</h1>
              <p className="auth-subtitle mx-auto max-w-xs">
                {t("resetPassword.invalidLink.message")}
              </p>
              <Link
                to="/forgot-password"
                className="auth-textlink mt-6"
              >
                {t("resetPassword.invalidLink.requestNew")} <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <>
              <AuthHeading icon={<Lock size={22} />} title={t("resetPassword.headline")} subtitle={t("resetPassword.description")} />

              <form className="space-y-4" onSubmit={handleSubmit(onValid)} noValidate>
                <FormError message={error} />
                <PasswordField
                  id="reset-new"
                  label={t("resetPassword.newPassword")}
                  placeholder={t("resetPassword.minChars")}
                  autoComplete="new-password"
                  footer={<PasswordStrength password={newPassword} />}
                  {...register("newPassword")}
                />
                <PasswordField
                  id="reset-confirm"
                  label={t("resetPassword.confirmPassword")}
                  placeholder={t("register.fields.repeatPassword")}
                  autoComplete="new-password"
                  footer={<PasswordMatch password={newPassword} confirmation={confirmPassword} />}
                  {...register("confirmPassword")}
                />
                <Button type="submit" variant="primary" fullWidth size="lg" loading={isSubmitting} icon={<Lock size={16} />}>
                  {isSubmitting ? t("resetPassword.saving") : t("resetPassword.submit")}
                </Button>
              </form>

              <p className="auth-switch">
                <Link to="/login" className="auth-textlink"><ArrowLeft size={15} />{t("common.backToLogin")}</Link>
              </p>
            </>
          )}
    </AuthLayout>
  );
}

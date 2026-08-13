// Form for changing the current user's password.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { authService } from "@tapizlabs/sdk/auth";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { X, Check, Lock } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { passwordChangeSchema, type PasswordChangeFields } from "../../schemas/settingsSchemas";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useToast } from "../../../../shared/hooks/useToast";
import { SettingsFormRow } from "../shared/SettingsFormRow";

function PasswordField({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-12 items-stretch rounded-xl border border-border-hi bg-ink-000/65 shadow-[0_1px_0_rgba(255,255,255,0.025)] transition-[border-color,background-color,box-shadow] duration-200 ease-out focus-within:border-primary-300/55 focus-within:bg-ink-000 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-primary-300)_12%,transparent)] motion-reduce:transition-none">
      <span className="grid w-12 shrink-0 place-items-center text-primary-300">
        <Lock size={15} />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const passwordInputClassName =
  "input-bare h-12 w-full border-0 bg-transparent px-3 text-sm text-txt-1 outline-none placeholder:text-txt-4 disabled:opacity-60";

interface PasswordFormProps {
  onBack: () => void;
  isAssistant: boolean;
  showIntro?: boolean;
}

export function PasswordChangeForm({ onBack, isAssistant, showIntro = true }: PasswordFormProps) {
  const { t } = useNamespace('settings');
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<PasswordChangeFields>({
    resolver: zodResolver(passwordChangeSchema),
  });

  const onValid = async (data: PasswordChangeFields) => {
    setServerError(null);
    try {
      if (isAssistant) await authService.changePasswordAssistant(data.pwCurrent, data.pwNew);
      else await authService.changePassword(data.pwCurrent, data.pwNew);
      reset();
      showToast(t("password.success"), true);
      onBack();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("password.errors.changeError")));
    }
  };
  const validationError = errors.pwCurrent
    ? t("password.errors.currentRequired")
    : errors.pwNew
      ? t("password.errors.minLength")
      : errors.pwConfirm
        ? t("password.errors.noMatch")
        : null;
  const formError = serverError ?? validationError;

  return (
    <div>
      {showIntro ? <div className="mb-6 flex items-start gap-3 border-b border-border/55 pb-5">
        <div className="flex h-9 w-8 shrink-0 items-center justify-center text-primary-300">
          <Lock size={18} />
        </div>
        <div>
          <div className="mb-0.5 font-display text-xs-plus font-bold text-txt-1">
            {t("password.title")}
          </div>
          <div className="text-xs-plus leading-relaxed text-txt-2">
            {t("password.description")}
          </div>
        </div>
      </div> : null}

      <form onSubmit={handleSubmit(onValid)} noValidate>
        <div className="divide-y divide-border/60">
          <SettingsFormRow
            title={t("password.currentPassword")}
            description={t("password.identityDescription")}
          >
            <label htmlFor="password-current" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("password.currentPassword")}</label>
            <PasswordField>
              <input id="password-current" type="password" autoComplete="current-password" aria-invalid={Boolean(errors.pwCurrent)} aria-describedby={formError ? "password-form-error" : undefined} className={passwordInputClassName} placeholder="••••••••" disabled={isSubmitting} {...register("pwCurrent")} />
            </PasswordField>
          </SettingsFormRow>

          <SettingsFormRow
            title={t("password.newPassword")}
            description={t("password.newDescription")}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="password-new" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("password.newPassword")}</label>
                <PasswordField>
                  <input id="password-new" type="password" autoComplete="new-password" aria-invalid={Boolean(errors.pwNew)} aria-describedby={formError ? "password-form-error" : undefined} className={passwordInputClassName} placeholder={t("password.minChars")} disabled={isSubmitting} {...register("pwNew")} />
                </PasswordField>
              </div>
              <div className="min-w-0">
                <label htmlFor="password-confirm" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("password.confirmPassword")}</label>
                <PasswordField>
                  <input id="password-confirm" type="password" autoComplete="new-password" aria-invalid={Boolean(errors.pwConfirm)} aria-describedby={formError ? "password-form-error" : undefined} className={passwordInputClassName} placeholder="••••••••" disabled={isSubmitting} {...register("pwConfirm")} />
                </PasswordField>
              </div>
            </div>
          </SettingsFormRow>
        </div>
        <div id="password-form-error"><FormError message={formError ?? ""} /></div>
        <div className="mt-4 flex flex-col-reverse gap-2 border-t border-border/55 pt-4 sm:flex-row sm:justify-end">
          <Button type="button" className="w-full sm:w-auto sm:min-w-36" variant="secondary" icon={<X size={14} />} onClick={() => { reset(); onBack(); }}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" className="w-full sm:w-auto sm:min-w-44" variant="primary" loading={isSubmitting} icon={<Check size={14} />}>
            {t("password.title")}
          </Button>
        </div>
      </form>
    </div>
  );
}

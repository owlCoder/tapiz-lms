// Form for changing the current user's password.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { authService } from "@tapizlabs/sdk/auth";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { X, Check, Lock } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { passwordChangeSchema, type PasswordChangeFields } from "../schemas/settingsSchemas";
import { useApiError } from "../../../shared/hooks/useApiError";

function PasswordField({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-stretch rounded-xl border border-border/65 bg-ink-100/60 transition-colors focus-within:border-primary-300/55 focus-within:bg-ink-100">
      <span className="grid w-11 shrink-0 place-items-center text-primary-300">
        <Lock size={15} />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const passwordInputClassName =
  "input-bare h-11 w-full border-0 bg-transparent px-3 text-sm text-txt-1 outline-none placeholder:text-txt-4 disabled:opacity-60";

interface PasswordFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

export function PasswordChangeForm({ onBack, isAssistant }: PasswordFormProps) {
  const { t } = useNamespace('settings');
  const { resolveApiError } = useApiError();
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<PasswordChangeFields>({
    resolver: zodResolver(passwordChangeSchema),
  });

  const onValid = async (data: PasswordChangeFields) => {
    setServerError(null);
    try {
      if (isAssistant) await authService.changePasswordAssistant(data.pwCurrent, data.pwNew);
      else await authService.changePassword(data.pwCurrent, data.pwNew);
      reset();
      onBack();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("password.errors.changeError")));
    }
  };

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="mb-4 flex items-center gap-3 rounded-2xl border border-border/55 bg-ink-200/72 p-4 sm:p-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
          <Lock size={18} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--color-txt-1)", marginBottom: 2 }}>
            {t("password.title")}
          </div>
          <div style={{ fontSize: 13, color: "var(--color-txt-3)", lineHeight: 1.55 }}>
            {t("password.description")}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("password.currentPassword")}</label>
          <PasswordField>
            <input type="password" className={passwordInputClassName} placeholder="••••••••" disabled={isSubmitting} {...register("pwCurrent")} />
          </PasswordField>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("password.newPassword")}</label>
          <PasswordField>
            <input type="password" className={passwordInputClassName} placeholder={t("password.minChars")} disabled={isSubmitting} {...register("pwNew")} />
          </PasswordField>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("password.confirmPassword")}</label>
          <PasswordField>
            <input type="password" className={passwordInputClassName} placeholder="••••••••" disabled={isSubmitting} {...register("pwConfirm")} />
          </PasswordField>
        </div>
        <FormError message={serverError ?? ""} />
        <div className="mt-4 flex gap-2 border-t border-border/55 pt-4">
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { reset(); onBack(); }}>
            {t("common.cancel")}
          </Button>
          <Button variant="primary" fullWidth loading={isSubmitting} icon={<Check size={14} />} onClick={handleSubmit(onValid)}>
            {t("password.title")}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Form for changing the current user's password.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { authService } from "@tapizlabs/sdk/auth";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { X, Check, LockIcon } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { passwordChangeSchema, type PasswordChangeFields } from "../schemas/settingsSchemas";

const fieldStyle = {
  display: "block",
  fontFamily: "var(--font-mono)",
  fontSize: 9,
  fontWeight: 600,
  letterSpacing: "0.15em",
  textTransform: "uppercase" as const,
  color: "var(--color-txt-4)",
  marginBottom: 6,
};

function PasswordField({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-stretch border border-border-hi bg-ink-100 transition-colors focus-within:border-primary-300 focus-within:shadow-[inset_3px_0_0_var(--color-signal-400)]">
      <span className="grid w-11 shrink-0 place-items-center text-primary-300">
        <LockIcon size={15} />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const passwordInputClassName =
  "h-11 w-full border-0 bg-transparent px-3 text-sm text-txt-1 outline-none placeholder:text-txt-4 disabled:opacity-60";

interface PasswordFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

export function PasswordChangeForm({ onBack, isAssistant }: PasswordFormProps) {
  const { t } = useNamespace('settings');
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
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setServerError(ax.response?.data?.message ?? t("password.errors.changeError"));
    }
  };

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="mb-5 flex items-center gap-3 border border-border border-t-2 border-t-primary-300 bg-ink-200 p-4">
        <div style={{
          width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0,
          background: "var(--color-icon-bg)", border: "1px solid var(--color-primary-300)",
          color: "var(--color-primary-300)",
        }}>
          <LockIcon size={18} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--color-txt-1)", marginBottom: 2 }}>
            {t("password.title")}
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.5 }}>
            {t("password.description")}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label style={fieldStyle}>{t("password.currentPassword")}</label>
          <PasswordField>
            <input type="password" className={passwordInputClassName} placeholder="••••••••" disabled={isSubmitting} {...register("pwCurrent")} />
          </PasswordField>
        </div>
        <div>
          <label style={fieldStyle}>{t("password.newPassword")}</label>
          <PasswordField>
            <input type="password" className={passwordInputClassName} placeholder={t("password.minChars")} disabled={isSubmitting} {...register("pwNew")} />
          </PasswordField>
        </div>
        <div>
          <label style={fieldStyle}>{t("password.confirmPassword")}</label>
          <PasswordField>
            <input type="password" className={passwordInputClassName} placeholder="••••••••" disabled={isSubmitting} {...register("pwConfirm")} />
          </PasswordField>
        </div>
        <FormError message={serverError ?? ""} />
        <div className="flex gap-2 border-t border-border pt-3">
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

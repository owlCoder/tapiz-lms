// Form for changing the current user's password.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { authService } from "../../../services/authService";
import { Button } from "../../../shared/components/ui/forms/Button";
import { FormError } from "../../../shared/components/ui/feedback/FormError";
import { X, Check, LockIcon } from "../../../shared/components/icons";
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
      <div className="flex items-center gap-3 mb-5">
        <div style={{
          width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0,
          background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.2)",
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
          <input type="password" className="input-field" style={{ width: "100%" }} placeholder="••••••••" disabled={isSubmitting} {...register("pwCurrent")} />
        </div>
        <div>
          <label style={fieldStyle}>{t("password.newPassword")}</label>
          <input type="password" className="input-field" style={{ width: "100%" }} placeholder={t("password.minChars")} disabled={isSubmitting} {...register("pwNew")} />
        </div>
        <div>
          <label style={fieldStyle}>{t("password.confirmPassword")}</label>
          <input type="password" className="input-field" style={{ width: "100%" }} placeholder="••••••••" disabled={isSubmitting} {...register("pwConfirm")} />
        </div>
        <FormError message={serverError ?? ""} />
        <div className="flex gap-2 pt-1">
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

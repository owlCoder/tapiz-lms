// Form to initiate account deactivation with a confirmation step.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useEffect, useState } from "react";
import { authService } from "../../../services/authService";
import { Button } from "../../../shared/components/ui/forms/Button";
import { FormError } from "../../../shared/components/ui/feedback/FormError";
import { X, Alert, Ban } from "../../../shared/components/icons";
import { useNamespace } from "../../../i18n/useNamespace";
import { deactivationSchema, type DeactivationFields } from "../schemas/settingsSchemas";

interface DeactivationFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

export function DeactivationForm({ onBack, isAssistant }: DeactivationFormProps) {
  const { t } = useNamespace('settings');
  const [serverError, setServerError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, formState: { isSubmitting } } = useForm<DeactivationFields>({
    resolver: zodResolver(deactivationSchema),
  });

  const { ref: rhfRef, ...rest } = register("password");

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  const onValid = async (data: DeactivationFields) => {
    setServerError(null);
    try {
      if (isAssistant) await authService.deactivateAccount(data.password);
      else await authService.deactivateStudentAccount(data.password);
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.assign("/login");
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setServerError(ax.response?.data?.message ?? t("deactivation.errors.deactivateError"));
    }
  };

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-center gap-3 mb-5">
        <div style={{
          width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0,
          background: "rgba(255,122,77,0.08)", border: "1px solid rgba(255,122,77,0.3)",
          color: "var(--color-warn)",
        }}>
          <Ban size={18} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--color-warn)", marginBottom: 2 }}>
            {t("deactivation.title")}
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.5 }}>
            {t("deactivation.description")}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 6 }}>
            {t("deactivation.currentPassword")}
          </label>
          <input
            type="password"
            placeholder="••••••••"
            className="input-field"
            style={{ width: "100%", borderColor: "rgba(255,122,77,0.4)" }}
            disabled={isSubmitting}
            ref={(el) => { rhfRef(el); (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = el; }}
            {...rest}
          />
        </div>

        <FormError message={serverError ?? ""} />

        <div className="flex gap-2 pt-1">
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onBack}>
            {t("common.cancel")}
          </Button>
          <Button variant="danger" fullWidth loading={isSubmitting} icon={<Alert size={14} />} onClick={handleSubmit(onValid)}>
            {t("deactivation.confirm")}
          </Button>
        </div>
      </div>
    </div>
  );
}

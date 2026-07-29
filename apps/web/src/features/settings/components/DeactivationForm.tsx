// Form to initiate account deactivation with a confirmation step.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useEffect, useState } from "react";
import { authService, storeRefreshToken } from "@tapizlabs/sdk/auth";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { X, Info, Ban } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { deactivationSchema, type DeactivationFields } from "../schemas/settingsSchemas";
import { useApiError } from "../../../shared/hooks/useApiError";

interface DeactivationFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

export function DeactivationForm({ onBack, isAssistant }: DeactivationFormProps) {
  const { t } = useNamespace('settings');
  const { resolveApiError } = useApiError();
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
      // The refresh token outlives the access token, so leaving it behind would keep a working
      // credential for an account the user just deactivated.
      storeRefreshToken(null);
      window.location.assign("/login");
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("deactivation.errors.deactivateError")));
    }
  };

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="mb-4 flex items-center gap-3 rounded-2xl border border-warn/20 bg-warn/5 p-4 sm:p-5">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-warn/25 bg-warn/8 text-warn">
          <Ban size={18} />
        </div>
        <div>
          <div className="mb-0.5 font-display text-xs-plus font-bold text-warn">
            {t("deactivation.title")}
          </div>
          <div className="text-xs-plus leading-relaxed text-txt-3">
            {t("deactivation.description")}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">
            {t("deactivation.currentPassword")}
          </label>
          <input
            type="password"
            placeholder="••••••••"
            className="input-field h-11 w-full rounded-xl border-warn/35"
            disabled={isSubmitting}
            ref={(el) => { rhfRef(el); (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = el; }}
            {...rest}
          />
        </div>

        <FormError message={serverError ?? ""} />

        <div className="mt-4 flex gap-2 border-t border-border/55 pt-4">
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onBack}>
            {t("common.cancel")}
          </Button>
          <Button variant="danger" fullWidth loading={isSubmitting} icon={<Info size={14} />} onClick={handleSubmit(onValid)}>
            {t("deactivation.confirm")}
          </Button>
        </div>
      </div>
    </div>
  );
}

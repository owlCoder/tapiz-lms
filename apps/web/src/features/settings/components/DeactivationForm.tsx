// Form to initiate account deactivation with a confirmation step.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useEffect, useState } from "react";
import { authService, storeRefreshToken } from "@tapizlabs/sdk/auth";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { X, Info, Lock } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { deactivationSchema, type DeactivationFields } from "../schemas/settingsSchemas";
import { useApiError } from "../../../shared/hooks/useApiError";
import { SettingsFormRow } from "./shared/SettingsFormRow";

interface DeactivationFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

export function DeactivationForm({ onBack, isAssistant }: DeactivationFormProps) {
  const { t } = useNamespace('settings');
  const { resolveApiError } = useApiError();
  const [serverError, setServerError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<DeactivationFields>({
    resolver: zodResolver(deactivationSchema),
  });

  const { ref: rhfRef, ...passwordRegistration } = register("password");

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
    <div>
      <form onSubmit={handleSubmit(onValid)} noValidate>
        <SettingsFormRow
          title={t("deactivation.confirmationTitle")}
          description={t("deactivation.confirmationDescription")}
          danger
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="deactivation-password" className="mb-1.5 block text-xs font-semibold text-txt-3">
                {t("deactivation.currentPassword")}
              </label>
              <div className="flex min-h-12 items-stretch rounded-xl border border-warn/35 bg-ink-000/65 transition-[border-color,box-shadow] duration-200 focus-within:border-warn/65 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-warn)_10%,transparent)] motion-reduce:transition-none">
                <span className="grid w-12 shrink-0 place-items-center text-warn"><Lock size={15} /></span>
                <input
                  type="password"
                  id="deactivation-password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={serverError || errors.password ? "deactivation-form-error" : undefined}
                  placeholder="••••••••"
                  className="input-bare h-12 min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-txt-1 outline-none"
                  disabled={isSubmitting}
                  ref={(el) => { rhfRef(el); (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = el; }}
                  {...passwordRegistration}
                />
              </div>
            </div>

            <div className="min-w-0">
              <label htmlFor="deactivation-confirm-password" className="mb-1.5 block text-xs font-semibold text-txt-3">
                {t("deactivation.confirmPassword")}
              </label>
              <div className="flex min-h-12 items-stretch rounded-xl border border-warn/35 bg-ink-000/65 transition-[border-color,box-shadow] duration-200 focus-within:border-warn/65 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-warn)_10%,transparent)] motion-reduce:transition-none">
                <span className="grid w-12 shrink-0 place-items-center text-warn"><Lock size={15} /></span>
                <input
                  type="password"
                  id="deactivation-confirm-password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={serverError || errors.password || errors.confirmPassword ? "deactivation-form-error" : undefined}
                  placeholder="••••••••"
                  className="input-bare h-12 min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-txt-1 outline-none"
                  disabled={isSubmitting}
                  {...register("confirmPassword")}
                />
              </div>
            </div>
          </div>
        </SettingsFormRow>

        <div id="deactivation-form-error">
          <FormError
            message={serverError
              ?? (errors.password
                ? t("deactivation.errors.passwordRequired")
                : errors.confirmPassword?.type === "too_small"
                  ? t("deactivation.errors.confirmRequired")
                  : errors.confirmPassword
                    ? t("deactivation.errors.passwordMismatch")
                    : "")}
          />
        </div>

        <div className="mt-4 flex flex-col-reverse gap-2 border-t border-warn/15 pt-4 sm:flex-row sm:justify-end">
          <Button type="button" className="w-full sm:w-auto sm:min-w-36" variant="secondary" icon={<X size={14} />} onClick={onBack}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" className="w-full sm:w-auto sm:min-w-44" variant="danger" loading={isSubmitting} icon={<Info size={14} />}>
            {t("deactivation.confirm")}
          </Button>
        </div>
      </form>
    </div>
  );
}

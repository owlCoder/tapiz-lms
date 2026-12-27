import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authService } from "@tapizlabs/sdk/auth";
import { useAuth } from "../../auth";
import { Ban, BaseModal, Button, FormError, Input, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useApiError } from "../../../shared/hooks/useApiError";
import { deactivationSchema, type DeactivationFields } from "../schemas/settingsSchemas";

interface DeactivationDialogProps {
  isAssistant: boolean;
  onClose: () => void;
}

/** Deactivating asks for the password twice. */
export function DeactivationDialog({ isAssistant, onClose }: DeactivationDialogProps) {
  const { t } = useNamespace("settings");
  const { resolveApiError } = useApiError();
  const { logout } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<DeactivationFields>({
    resolver: zodResolver(deactivationSchema),
  });

  const deactivate = handleSubmit(async (data) => {
    setServerError(null);
    try {
      if (isAssistant) await authService.deactivateAccount(data.password);
      else await authService.deactivateStudentAccount(data.password);
      // Waited for: reloading would cut the request that closes the session.
      await logout();
      window.location.assign("/login");
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("deactivation.errors.deactivateError")));
    }
  });
  const invalid = errors.password
    ? t("deactivation.errors.passwordRequired")
    : errors.confirmPassword?.type === "too_small"
      ? t("deactivation.errors.confirmRequired")
      : errors.confirmPassword
        ? t("deactivation.errors.passwordMismatch")
        : null;

  return (
    <BaseModal
      isOpen
      size="sm"
      icon={<Ban size={18} />}
      title={t("account.deactivate")}
      subtitle={t("deactivation.description")}
      onClose={onClose}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={onClose}>{t("common.cancel")}</Button>
          <Button variant="danger" icon={<Ban size={14} />} loading={isSubmitting} onClick={() => { void deactivate(); }}>{t("deactivation.confirm")}</Button>
        </>
      )}
    >
      <form onSubmit={deactivate} noValidate className="space-y-4">
        <p className="text-sm leading-relaxed text-txt-2">{t("deactivation.confirmationDescription")}</p>
        <label className="block">
          <span className="label">{t("deactivation.currentPassword")}</span>
          <Input type="password" autoComplete="current-password" aria-invalid={Boolean(errors.password)} {...register("password")} />
        </label>
        <label className="block">
          <span className="label">{t("deactivation.confirmPassword")}</span>
          <Input type="password" autoComplete="current-password" aria-invalid={Boolean(errors.confirmPassword)} {...register("confirmPassword")} />
        </label>
        <FormError message={serverError ?? invalid} />
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </BaseModal>
  );
}

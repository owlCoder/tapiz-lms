import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authService } from "@tapizlabs/sdk/auth";
import { Input, Lock } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FormDialog } from "../../../../shared/components/ui/FormDialog";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useToast } from "../../../../shared/hooks/useToast";
import { passwordChangeSchema, type PasswordChangeFields } from "../../schemas/settingsSchemas";

interface PasswordDialogProps {
  isAssistant: boolean;
  onClose: () => void;
}

export function PasswordDialog({ isAssistant, onClose }: PasswordDialogProps) {
  const { t } = useNamespace("settings");
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<PasswordChangeFields>({
    resolver: zodResolver(passwordChangeSchema),
  });

  const save = handleSubmit(async (data) => {
    setServerError(null);
    try {
      if (isAssistant) await authService.changePasswordAssistant(data.pwCurrent, data.pwNew);
      else await authService.changePassword(data.pwCurrent, data.pwNew);
      showToast(t("password.success"), true);
      onClose();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("password.errors.changeError")));
    }
  });
  const invalid = errors.pwCurrent
    ? t("password.errors.currentRequired")
    : errors.pwNew
      ? t("password.errors.minLength")
      : errors.pwConfirm
        ? t("password.errors.noMatch")
        : null;

  return (
    <FormDialog
      title={t("password.title")}
      subtitle={t("password.description")}
      icon={<Lock size={18} />}
      size="sm"
      saveLabel={t("password.title")}
      cancelLabel={t("common.cancel")}
      saving={isSubmitting}
      error={serverError ?? invalid}
      onSubmit={() => { void save(); }}
      onClose={onClose}
    >
      <label className="block">
        <span className="label">{t("password.currentPassword")}</span>
        <Input type="password" autoComplete="current-password" aria-invalid={Boolean(errors.pwCurrent)} {...register("pwCurrent")} />
      </label>
      <label className="block">
        <span className="label">{t("password.newPassword")}</span>
        <Input type="password" autoComplete="new-password" placeholder={t("password.minChars")} aria-invalid={Boolean(errors.pwNew)} {...register("pwNew")} />
      </label>
      <label className="block">
        <span className="label">{t("password.confirmPassword")}</span>
        <Input type="password" autoComplete="new-password" aria-invalid={Boolean(errors.pwConfirm)} {...register("pwConfirm")} />
      </label>
    </FormDialog>
  );
}

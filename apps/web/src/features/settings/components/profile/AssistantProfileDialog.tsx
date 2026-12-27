import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input, User } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FormDialog } from "../../../../shared/components/ui/FormDialog";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useToast } from "../../../../shared/hooks/useToast";
import { useUpdateAssistantProfile } from "../../hooks/useProfileQueries";
import { profileAssistantSchema, type ProfileAssistantFields } from "../../schemas/settingsSchemas";

interface AssistantProfileDialogProps {
  firstName: string;
  lastName: string;
  email: string;
  onClose: () => void;
}

export function AssistantProfileDialog({ firstName, lastName, email, onClose }: AssistantProfileDialogProps) {
  const { t } = useNamespace("settings");
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const update = useUpdateAssistantProfile();
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileAssistantFields>({
    resolver: zodResolver(profileAssistantSchema),
    defaultValues: { firstName, lastName, email },
  });

  const save = handleSubmit(async (data) => {
    setServerError(null);
    try {
      await update.mutateAsync({ firstName: data.firstName.trim(), lastName: data.lastName.trim(), email: data.email?.trim() || undefined });
      showToast(t("profile.success"), true);
      onClose();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("profile.errors.updateError")));
    }
  });
  const invalid = errors.firstName || errors.lastName ? t("profile.errors.nameRequired") : errors.email ? t("profile.errors.emailInvalid") : null;

  return (
    <FormDialog
      title={t("account.editData")}
      subtitle={t("profile.descAssistant")}
      icon={<User size={18} />}
      saveLabel={t("profile.save")}
      cancelLabel={t("common.cancel")}
      saving={update.isPending}
      error={serverError ?? invalid}
      onSubmit={() => { void save(); }}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">{t("profile.firstName")}</span>
          <Input autoComplete="given-name" aria-invalid={Boolean(errors.firstName)} {...register("firstName")} />
        </label>
        <label className="block">
          <span className="label">{t("profile.lastName")}</span>
          <Input autoComplete="family-name" aria-invalid={Boolean(errors.lastName)} {...register("lastName")} />
        </label>
      </div>
      <label className="block">
        <span className="label">{t("profile.email")}</span>
        <Input type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} {...register("email")} />
      </label>
    </FormDialog>
  );
}

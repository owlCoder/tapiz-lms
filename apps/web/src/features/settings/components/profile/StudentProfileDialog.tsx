import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input, User } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FormDialog } from "../../../../shared/components/ui/FormDialog";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useToast } from "../../../../shared/hooks/useToast";
import { useUpdateStudentProfile } from "../../hooks/useProfileQueries";
import { profileStudentSchema, type ProfileStudentFields } from "../../schemas/settingsSchemas";

interface StudentProfileDialogProps {
  firstName: string;
  lastName: string;
  group: number | null;
  onClose: () => void;
}

export function StudentProfileDialog({ firstName, lastName, group, onClose }: StudentProfileDialogProps) {
  const { t } = useNamespace("settings");
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const update = useUpdateStudentProfile();
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileStudentFields>({
    resolver: zodResolver(profileStudentSchema),
    defaultValues: { firstName, lastName, grupa: group != null ? String(group) : "" },
  });

  const save = handleSubmit(async (data) => {
    setServerError(null);
    try {
      await update.mutateAsync({ firstName: data.firstName.trim(), lastName: data.lastName.trim(), grupa: data.grupa ? parseInt(data.grupa, 10) : null });
      showToast(t("profile.success"), true);
      onClose();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("profile.errors.updateError")));
    }
  });
  const invalid = errors.firstName || errors.lastName ? t("profile.errors.nameRequired") : errors.grupa ? t("profile.errors.groupRange") : null;

  return (
    <FormDialog
      title={t("account.editData")}
      subtitle={t("profile.descStudent")}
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
        <span className="label">{t("profile.group")}</span>
        <Input inputMode="numeric" placeholder={t("profile.groupPlaceholder")} aria-invalid={Boolean(errors.grupa)} {...register("grupa")} />
      </label>
    </FormDialog>
  );
}

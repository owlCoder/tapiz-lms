// Form for editing the current user's basic profile data.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { X, Check, User, Mail, Hash } from "@tapizlabs/ui";
import { useUpdateStudentProfile, useUpdateAssistantProfile } from "../hooks/useProfileQueries";
import { useNamespace } from "../../../i18n/useNamespace";
import { profileStudentSchema, profileAssistantSchema, type ProfileStudentFields, type ProfileAssistantFields } from "../schemas/settingsSchemas";
import { useApiError } from "../../../shared/hooks/useApiError";

function FieldControl({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex items-stretch rounded-xl border border-border/65 bg-ink-100/60 transition-colors focus-within:border-primary-300/55 focus-within:bg-ink-100"
    >
      <span className="grid w-11 shrink-0 place-items-center text-primary-300">{icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const inputClassName =
  "input-bare h-11 w-full border-0 bg-transparent px-3 text-sm text-txt-1 outline-none placeholder:text-txt-4 disabled:opacity-60";

interface Props {
  isAssistant: boolean;
  initialFirstName: string;
  initialLastName: string;
  initialEmail?: string;
  initialGrupa?: number | null;
  onBack: () => void;
  onSuccess: () => void;
}

function AssistantProfileForm({ initialFirstName, initialLastName, initialEmail, onBack, onSuccess }: Omit<Props, "isAssistant" | "initialGrupa">) {
  const { t } = useNamespace('settings');
  const { resolveApiError } = useApiError();
  const [serverError, setServerError] = useState<string | null>(null);
  const updateAssistant = useUpdateAssistantProfile();

  const { register, handleSubmit } = useForm<ProfileAssistantFields>({
    resolver: zodResolver(profileAssistantSchema),
    defaultValues: { firstName: initialFirstName, lastName: initialLastName, email: initialEmail ?? "" },
  });

  const onValid = async (data: ProfileAssistantFields) => {
    setServerError(null);
    try {
      await updateAssistant.mutateAsync({ firstName: data.firstName.trim(), lastName: data.lastName.trim(), email: data.email?.trim() || undefined });
      onSuccess();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("profile.errors.updateError")));
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.firstName")}</label>
        <FieldControl icon={<User size={15} />}>
          <input className={inputClassName} placeholder={t("profile.firstNamePlaceholder")} disabled={updateAssistant.isPending} {...register("firstName")} />
        </FieldControl>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.lastName")}</label>
        <FieldControl icon={<User size={15} />}>
          <input className={inputClassName} placeholder={t("profile.lastNamePlaceholder")} disabled={updateAssistant.isPending} {...register("lastName")} />
        </FieldControl>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.email")}</label>
        <FieldControl icon={<Mail size={15} />}>
          <input type="email" className={inputClassName} placeholder={t("profile.emailPlaceholder")} disabled={updateAssistant.isPending} {...register("email")} />
        </FieldControl>
      </div>
      <FormError message={serverError ?? ""} />
      <div className="mt-4 flex gap-2 border-t border-border/55 pt-4">
        <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onBack} disabled={updateAssistant.isPending}>{t("common.cancel")}</Button>
        <Button variant="primary" fullWidth loading={updateAssistant.isPending} icon={<Check size={14} />} onClick={handleSubmit(onValid)}>{t("profile.save")}</Button>
      </div>
    </div>
  );
}

function StudentProfileForm({ initialFirstName, initialLastName, initialGrupa, onBack, onSuccess }: Omit<Props, "isAssistant" | "initialEmail">) {
  const { t } = useNamespace('settings');
  const { resolveApiError } = useApiError();
  const [serverError, setServerError] = useState<string | null>(null);
  const updateStudent = useUpdateStudentProfile();

  const { register, handleSubmit } = useForm<ProfileStudentFields>({
    resolver: zodResolver(profileStudentSchema),
    defaultValues: { firstName: initialFirstName, lastName: initialLastName, grupa: initialGrupa != null ? String(initialGrupa) : "" },
  });

  const onValid = async (data: ProfileStudentFields) => {
    setServerError(null);
    try {
      const grupaNum = data.grupa ? parseInt(data.grupa, 10) : null;
      await updateStudent.mutateAsync({ firstName: data.firstName.trim(), lastName: data.lastName.trim(), grupa: grupaNum });
      onSuccess();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("profile.errors.updateError")));
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.firstName")}</label>
        <FieldControl icon={<User size={15} />}>
          <input className={inputClassName} placeholder={t("profile.firstNamePlaceholder")} disabled={updateStudent.isPending} {...register("firstName")} />
        </FieldControl>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.lastName")}</label>
        <FieldControl icon={<User size={15} />}>
          <input className={inputClassName} placeholder={t("profile.lastNamePlaceholder")} disabled={updateStudent.isPending} {...register("lastName")} />
        </FieldControl>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.group")}</label>
        <FieldControl icon={<Hash size={15} />}>
          <input className={inputClassName} placeholder={t("profile.groupPlaceholder")} disabled={updateStudent.isPending} {...register("grupa")} />
        </FieldControl>
      </div>
      <FormError message={serverError ?? ""} />
      <div className="mt-4 flex gap-2 border-t border-border/55 pt-4">
        <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onBack} disabled={updateStudent.isPending}>{t("common.cancel")}</Button>
        <Button variant="primary" fullWidth loading={updateStudent.isPending} icon={<Check size={14} />} onClick={handleSubmit(onValid)}>{t("profile.save")}</Button>
      </div>
    </div>
  );
}

export function ProfileEditForm({ isAssistant, initialFirstName, initialLastName, initialEmail, initialGrupa, onBack, onSuccess }: Props) {
  const { t } = useNamespace('settings');

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="mb-4 flex items-center gap-3 rounded-2xl border border-border/55 bg-ink-200/72 p-4 sm:p-5">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
          <User size={18} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--color-txt-1)", marginBottom: 2 }}>{t("profile.title")}</div>
          <div style={{ fontSize: 13, color: "var(--color-txt-3)", lineHeight: 1.55 }}>{isAssistant ? t("profile.descAssistant") : t("profile.descStudent")}</div>
        </div>
      </div>
      {isAssistant
        ? <AssistantProfileForm initialFirstName={initialFirstName} initialLastName={initialLastName} initialEmail={initialEmail} onBack={onBack} onSuccess={onSuccess} />
        : <StudentProfileForm initialFirstName={initialFirstName} initialLastName={initialLastName} initialGrupa={initialGrupa} onBack={onBack} onSuccess={onSuccess} />
      }
    </div>
  );
}

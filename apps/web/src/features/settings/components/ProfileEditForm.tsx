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
import { useToast } from "../../../shared/hooks/useToast";
import { SettingsFormRow } from "./shared/SettingsFormRow";

function FieldControl({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex min-h-12 items-stretch rounded-xl border border-border-hi bg-ink-000/65 shadow-[0_1px_0_rgba(255,255,255,0.025)] transition-[border-color,background-color,box-shadow] duration-200 ease-out focus-within:border-primary-300/55 focus-within:bg-ink-000 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-primary-300)_12%,transparent)] motion-reduce:transition-none"
    >
      <span className="grid w-12 shrink-0 place-items-center text-primary-300">{icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const inputClassName =
  "input-bare h-12 w-full border-0 bg-transparent px-3 text-sm text-txt-1 outline-none placeholder:text-txt-4 disabled:opacity-60";

interface Props {
  isAssistant: boolean;
  initialFirstName: string;
  initialLastName: string;
  initialEmail?: string;
  initialGrupa?: number | null;
  onBack: () => void;
  onSuccess: () => void;
  showIntro?: boolean;
}

function AssistantProfileForm({ initialFirstName, initialLastName, initialEmail, onBack, onSuccess }: Omit<Props, "isAssistant" | "initialGrupa">) {
  const { t } = useNamespace('settings');
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const updateAssistant = useUpdateAssistantProfile();

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileAssistantFields>({
    resolver: zodResolver(profileAssistantSchema),
    defaultValues: { firstName: initialFirstName, lastName: initialLastName, email: initialEmail ?? "" },
  });

  const onValid = async (data: ProfileAssistantFields) => {
    setServerError(null);
    try {
      await updateAssistant.mutateAsync({ firstName: data.firstName.trim(), lastName: data.lastName.trim(), email: data.email?.trim() || undefined });
      showToast(t("profile.success"), true);
      onSuccess();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("profile.errors.updateError")));
    }
  };
  const validationError = errors.firstName || errors.lastName
    ? t("profile.errors.nameRequired")
    : errors.email
      ? t("profile.errors.emailInvalid")
      : null;
  const formError = serverError ?? validationError;

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate>
      <div className="divide-y divide-border/60">
        <SettingsFormRow title={t("profile.identityTitle")} description={t("profile.identityDescription")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="profile-first-name" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.firstName")}</label>
              <FieldControl icon={<User size={15} />}>
                <input id="profile-first-name" autoComplete="given-name" aria-invalid={Boolean(errors.firstName)} aria-describedby={formError ? "assistant-profile-form-error" : undefined} className={inputClassName} placeholder={t("profile.firstNamePlaceholder")} disabled={updateAssistant.isPending} {...register("firstName")} />
              </FieldControl>
            </div>
            <div className="min-w-0">
              <label htmlFor="profile-last-name" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.lastName")}</label>
              <FieldControl icon={<User size={15} />}>
                <input id="profile-last-name" autoComplete="family-name" aria-invalid={Boolean(errors.lastName)} aria-describedby={formError ? "assistant-profile-form-error" : undefined} className={inputClassName} placeholder={t("profile.lastNamePlaceholder")} disabled={updateAssistant.isPending} {...register("lastName")} />
              </FieldControl>
            </div>
          </div>
        </SettingsFormRow>
        <SettingsFormRow title={t("profile.contactTitle")} description={t("profile.contactDescription")}>
          <label htmlFor="profile-email" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.email")}</label>
          <FieldControl icon={<Mail size={15} />}>
            <input id="profile-email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={formError ? "assistant-profile-form-error" : undefined} className={inputClassName} placeholder={t("profile.emailPlaceholder")} disabled={updateAssistant.isPending} {...register("email")} />
          </FieldControl>
        </SettingsFormRow>
      </div>
      <div id="assistant-profile-form-error"><FormError message={formError ?? ""} /></div>
      <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border/55 pt-4 sm:flex-row sm:justify-end">
        <Button type="button" className="w-full sm:w-auto sm:min-w-36" variant="secondary" icon={<X size={14} />} onClick={onBack} disabled={updateAssistant.isPending}>{t("common.cancel")}</Button>
        <Button type="submit" className="w-full sm:w-auto sm:min-w-44" variant="primary" loading={updateAssistant.isPending} icon={<Check size={14} />}>{t("profile.save")}</Button>
      </div>
    </form>
  );
}

function StudentProfileForm({ initialFirstName, initialLastName, initialGrupa, onBack, onSuccess }: Omit<Props, "isAssistant" | "initialEmail">) {
  const { t } = useNamespace('settings');
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const updateStudent = useUpdateStudentProfile();

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileStudentFields>({
    resolver: zodResolver(profileStudentSchema),
    defaultValues: { firstName: initialFirstName, lastName: initialLastName, grupa: initialGrupa != null ? String(initialGrupa) : "" },
  });

  const onValid = async (data: ProfileStudentFields) => {
    setServerError(null);
    try {
      const grupaNum = data.grupa ? parseInt(data.grupa, 10) : null;
      await updateStudent.mutateAsync({ firstName: data.firstName.trim(), lastName: data.lastName.trim(), grupa: grupaNum });
      showToast(t("profile.success"), true);
      onSuccess();
    } catch (err: unknown) {
      setServerError(resolveApiError(err, t("profile.errors.updateError")));
    }
  };
  const validationError = errors.firstName || errors.lastName
    ? t("profile.errors.nameRequired")
    : errors.grupa
      ? t("profile.errors.groupRange")
      : null;
  const formError = serverError ?? validationError;

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate>
      <div className="divide-y divide-border/60">
        <SettingsFormRow title={t("profile.identityTitle")} description={t("profile.identityDescription")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="student-profile-first-name" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.firstName")}</label>
              <FieldControl icon={<User size={15} />}>
                <input id="student-profile-first-name" autoComplete="given-name" aria-invalid={Boolean(errors.firstName)} aria-describedby={formError ? "student-profile-form-error" : undefined} className={inputClassName} placeholder={t("profile.firstNamePlaceholder")} disabled={updateStudent.isPending} {...register("firstName")} />
              </FieldControl>
            </div>
            <div className="min-w-0">
              <label htmlFor="student-profile-last-name" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.lastName")}</label>
              <FieldControl icon={<User size={15} />}>
                <input id="student-profile-last-name" autoComplete="family-name" aria-invalid={Boolean(errors.lastName)} aria-describedby={formError ? "student-profile-form-error" : undefined} className={inputClassName} placeholder={t("profile.lastNamePlaceholder")} disabled={updateStudent.isPending} {...register("lastName")} />
              </FieldControl>
            </div>
          </div>
        </SettingsFormRow>
        <SettingsFormRow title={t("profile.studyTitle")} description={t("profile.studyDescription")}>
          <div className="sm:max-w-md">
            <label htmlFor="student-profile-group" className="mb-1.5 block text-xs font-semibold text-txt-3">{t("profile.group")}</label>
            <FieldControl icon={<Hash size={15} />}>
              <input id="student-profile-group" inputMode="numeric" aria-invalid={Boolean(errors.grupa)} aria-describedby={formError ? "student-profile-form-error" : undefined} className={inputClassName} placeholder={t("profile.groupPlaceholder")} disabled={updateStudent.isPending} {...register("grupa")} />
            </FieldControl>
          </div>
        </SettingsFormRow>
      </div>
      <div id="student-profile-form-error"><FormError message={formError ?? ""} /></div>
      <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border/55 pt-4 sm:flex-row sm:justify-end">
        <Button type="button" className="w-full sm:w-auto sm:min-w-36" variant="secondary" icon={<X size={14} />} onClick={onBack} disabled={updateStudent.isPending}>{t("common.cancel")}</Button>
        <Button type="submit" className="w-full sm:w-auto sm:min-w-44" variant="primary" loading={updateStudent.isPending} icon={<Check size={14} />}>{t("profile.save")}</Button>
      </div>
    </form>
  );
}

export function ProfileEditForm({ isAssistant, initialFirstName, initialLastName, initialEmail, initialGrupa, onBack, onSuccess, showIntro = true }: Props) {
  const { t } = useNamespace('settings');

  return (
    <div>
      {showIntro ? <div className="mb-6 flex items-start gap-3 border-b border-border/55 pb-5">
        <div className="grid h-9 w-8 shrink-0 place-items-center text-primary-300">
          <User size={18} />
        </div>
        <div>
          <div className="mb-0.5 font-display text-xs-plus font-bold text-txt-1">{t("profile.title")}</div>
          <div className="text-xs-plus leading-relaxed text-txt-2">{isAssistant ? t("profile.descAssistant") : t("profile.descStudent")}</div>
        </div>
      </div> : null}
      {isAssistant
        ? <AssistantProfileForm initialFirstName={initialFirstName} initialLastName={initialLastName} initialEmail={initialEmail} onBack={onBack} onSuccess={onSuccess} />
        : <StudentProfileForm initialFirstName={initialFirstName} initialLastName={initialLastName} initialGrupa={initialGrupa} onBack={onBack} onSuccess={onSuccess} />
      }
    </div>
  );
}

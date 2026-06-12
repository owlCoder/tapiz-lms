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

const labelStyle = {
  display: "block",
  fontFamily: "var(--font-mono)",
  fontSize: 9,
  fontWeight: 600,
  letterSpacing: "0.15em",
  textTransform: "uppercase" as const,
  color: "var(--color-txt-4)",
  marginBottom: 6,
};

function FieldControl({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex items-stretch border border-border-hi bg-ink-100 transition-colors focus-within:border-primary-300 focus-within:shadow-[inset_3px_0_0_var(--color-signal-400)]"
    >
      <span className="grid w-11 shrink-0 place-items-center text-primary-300">{icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const inputClassName =
  "h-11 w-full border-0 bg-transparent px-3 text-sm text-txt-1 outline-none placeholder:text-txt-4 disabled:opacity-60";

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
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setServerError(ax.response?.data?.message ?? t("profile.errors.updateError"));
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label style={labelStyle}>{t("profile.firstName")}</label>
        <FieldControl icon={<User size={15} />}>
          <input className={inputClassName} placeholder={t("profile.firstNamePlaceholder")} disabled={updateAssistant.isPending} {...register("firstName")} />
        </FieldControl>
      </div>
      <div>
        <label style={labelStyle}>{t("profile.lastName")}</label>
        <FieldControl icon={<User size={15} />}>
          <input className={inputClassName} placeholder={t("profile.lastNamePlaceholder")} disabled={updateAssistant.isPending} {...register("lastName")} />
        </FieldControl>
      </div>
      <div>
        <label style={labelStyle}>{t("profile.email")}</label>
        <FieldControl icon={<Mail size={15} />}>
          <input type="email" className={inputClassName} placeholder={t("profile.emailPlaceholder")} disabled={updateAssistant.isPending} {...register("email")} />
        </FieldControl>
      </div>
      <FormError message={serverError ?? ""} />
      <div className="flex gap-2 border-t border-border pt-3">
        <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onBack} disabled={updateAssistant.isPending}>{t("common.cancel")}</Button>
        <Button variant="primary" fullWidth loading={updateAssistant.isPending} icon={<Check size={14} />} onClick={handleSubmit(onValid)}>{t("profile.save")}</Button>
      </div>
    </div>
  );
}

function StudentProfileForm({ initialFirstName, initialLastName, initialGrupa, onBack, onSuccess }: Omit<Props, "isAssistant" | "initialEmail">) {
  const { t } = useNamespace('settings');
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
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setServerError(ax.response?.data?.message ?? t("profile.errors.updateError"));
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label style={labelStyle}>{t("profile.firstName")}</label>
        <FieldControl icon={<User size={15} />}>
          <input className={inputClassName} placeholder={t("profile.firstNamePlaceholder")} disabled={updateStudent.isPending} {...register("firstName")} />
        </FieldControl>
      </div>
      <div>
        <label style={labelStyle}>{t("profile.lastName")}</label>
        <FieldControl icon={<User size={15} />}>
          <input className={inputClassName} placeholder={t("profile.lastNamePlaceholder")} disabled={updateStudent.isPending} {...register("lastName")} />
        </FieldControl>
      </div>
      <div>
        <label style={labelStyle}>{t("profile.group")}</label>
        <FieldControl icon={<Hash size={15} />}>
          <input className={inputClassName} placeholder={t("profile.groupPlaceholder")} disabled={updateStudent.isPending} {...register("grupa")} />
        </FieldControl>
      </div>
      <FormError message={serverError ?? ""} />
      <div className="flex gap-2 border-t border-border pt-3">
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
      <div className="mb-5 flex items-center gap-3 border border-border border-t-2 border-t-primary-300 bg-ink-200 p-4">
        <div style={{ width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0, background: "var(--color-icon-bg)", border: "1px solid var(--color-primary-300)", color: "var(--color-primary-300)" }}>
          <User size={18} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--color-txt-1)", marginBottom: 2 }}>{t("profile.title")}</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.5 }}>{isAssistant ? t("profile.descAssistant") : t("profile.descStudent")}</div>
        </div>
      </div>
      {isAssistant
        ? <AssistantProfileForm initialFirstName={initialFirstName} initialLastName={initialLastName} initialEmail={initialEmail} onBack={onBack} onSuccess={onSuccess} />
        : <StudentProfileForm initialFirstName={initialFirstName} initialLastName={initialLastName} initialGrupa={initialGrupa} onBack={onBack} onSuccess={onSuccess} />
      }
    </div>
  );
}


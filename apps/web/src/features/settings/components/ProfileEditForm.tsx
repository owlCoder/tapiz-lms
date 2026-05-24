// Form for editing the current user's basic profile data.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Button } from "../../../shared/components/ui/forms/Button";
import { FormError } from "../../../shared/components/ui/feedback/FormError";
import { X, Check, User } from "../../../shared/components/icons";
import { useUpdateStudentProfile, useUpdateAssistantProfile } from "../../../features/settings/hooks/useProfileQueries";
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
      <div><label style={labelStyle}>{t("profile.firstName")}</label><input className="input-field" style={{ width: "100%" }} placeholder={t("profile.firstNamePlaceholder")} disabled={updateAssistant.isPending} {...register("firstName")} /></div>
      <div><label style={labelStyle}>{t("profile.lastName")}</label><input className="input-field" style={{ width: "100%" }} placeholder={t("profile.lastNamePlaceholder")} disabled={updateAssistant.isPending} {...register("lastName")} /></div>
      <div><label style={labelStyle}>{t("profile.email")}</label><input type="email" className="input-field" style={{ width: "100%" }} placeholder={t("profile.emailPlaceholder")} disabled={updateAssistant.isPending} {...register("email")} /></div>
      <FormError message={serverError ?? ""} />
      <div className="flex gap-2 pt-1">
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
      <div><label style={labelStyle}>{t("profile.firstName")}</label><input className="input-field" style={{ width: "100%" }} placeholder={t("profile.firstNamePlaceholder")} disabled={updateStudent.isPending} {...register("firstName")} /></div>
      <div><label style={labelStyle}>{t("profile.lastName")}</label><input className="input-field" style={{ width: "100%" }} placeholder={t("profile.lastNamePlaceholder")} disabled={updateStudent.isPending} {...register("lastName")} /></div>
      <div><label style={labelStyle}>{t("profile.group")}</label><input className="input-field" style={{ width: "100%" }} placeholder={t("profile.groupPlaceholder")} disabled={updateStudent.isPending} {...register("grupa")} /></div>
      <FormError message={serverError ?? ""} />
      <div className="flex gap-2 pt-1">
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
      <div className="flex items-center gap-3 mb-5">
        <div style={{ width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0, background: "var(--color-icon-bg)", border: "1px solid var(--color-border-hi)", color: "var(--color-primary-300)" }}>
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

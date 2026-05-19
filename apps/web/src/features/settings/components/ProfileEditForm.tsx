// Form for editing the current user's basic profile data.
import { useState } from "react";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SInput } from "./shared/SInput";
import { ErrBanner } from "./shared/ErrBanner";
import { X, Check, User } from "../../../shared/components/icons";
import { useUpdateStudentProfile, useUpdateAssistantProfile } from "../../../features/settings/hooks/useProfileQueries";
import { useNamespace } from "../../../i18n/useNamespace";

interface Props {
  isAssistant: boolean;
  initialFirstName: string;
  initialLastName: string;
  initialEmail?: string;
  initialGrupa?: number | null;
  onBack: () => void;
  onSuccess: () => void;
}

export function ProfileEditForm({ isAssistant, initialFirstName, initialLastName, initialEmail, initialGrupa, onBack, onSuccess }: Props) {
  const { t } = useNamespace('settings');
  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [email, setEmail] = useState(initialEmail ?? "");
  const [grupa, setGrupa] = useState(initialGrupa != null ? String(initialGrupa) : "");
  const [error, setError] = useState<string | null>(null);

  const updateStudent = useUpdateStudentProfile();
  const updateAssistant = useUpdateAssistantProfile();
  const isPending = updateStudent.isPending || updateAssistant.isPending;

  const handleSave = async () => {
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError(t("profile.errors.nameRequired"));
      return;
    }
    try {
      if (isAssistant) {
        await updateAssistant.mutateAsync({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() || undefined });
      } else {
        const grupaNum = grupa.trim() === "" ? null : parseInt(grupa.trim(), 10);
        if (grupa.trim() !== "" && (isNaN(grupaNum!) || grupaNum! < 1 || grupaNum! > 100)) {
          setError(t("profile.errors.groupRange"));
          return;
        }
        await updateStudent.mutateAsync({ firstName: firstName.trim(), lastName: lastName.trim(), grupa: grupaNum });
      }
      onSuccess();
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? t("profile.errors.updateError"));
    }
  };

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-center gap-3 mb-5">
        <div style={{
          width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0,
          background: "var(--color-icon-bg)", border: "1px solid var(--color-border-hi)",
          color: "var(--color-primary-300)",
        }}>
          <User size={18} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--color-txt-1)", marginBottom: 2 }}>
            {t("profile.title")}
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.5 }}>
            {isAssistant ? t("profile.descAssistant") : t("profile.descStudent")}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <SInput label={t("profile.firstName")} value={firstName} onChange={setFirstName} placeholder={t("profile.firstNamePlaceholder")} disabled={isPending} />
        <SInput label={t("profile.lastName")} value={lastName} onChange={setLastName} placeholder={t("profile.lastNamePlaceholder")} disabled={isPending} />
        {isAssistant && (
          <SInput label={t("profile.email")} type="email" value={email} onChange={setEmail} placeholder={t("profile.emailPlaceholder")} disabled={isPending} />
        )}
        {!isAssistant && (
          <SInput label={t("profile.group")} value={grupa} onChange={setGrupa} placeholder={t("profile.groupPlaceholder")} disabled={isPending} />
        )}
        {error && <ErrBanner msg={error} />}
        <div className="flex gap-2 pt-1">
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onBack} disabled={isPending}>
            {t("common.cancel")}
          </Button>
          <Button variant="primary" fullWidth loading={isPending} icon={<Check size={14} />} onClick={handleSave}>
            {t("profile.save")}
          </Button>
        </div>
      </div>
    </div>
  );
}

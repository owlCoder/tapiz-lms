import { Eye, EyeOff, Info } from "@tapizlabs/ui";
import type { AddStudentForm } from "./types";

interface IdentityFieldsSectionProps {
  form: AddStudentForm;
  t: (key: string, params?: Record<string, unknown>) => string;
  autoEmail: string;
  showPw: boolean;
  emailManuallyEdited: boolean;
  onFieldChange: (field: keyof AddStudentForm, value: string) => void;
  onEmailChange: (value: string) => void;
  onResetEmail: () => void;
  onTogglePassword: () => void;
}

export function IdentityFieldsSection({
  form,
  t,
  autoEmail,
  showPw,
  emailManuallyEdited,
  onFieldChange,
  onEmailChange,
  onResetEmail,
  onTogglePassword,
}: IdentityFieldsSectionProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="label">{t("students.add.lastNameLabel")}</label>
        <input
          className="input-field w-full"
          placeholder={t("students.add.lastNamePlaceholder")}
          value={form.lastName}
          onChange={(event) => onFieldChange("lastName", event.target.value)}
        />
      </div>

      <div>
        <label className="label">{t("students.add.firstNameLabel")}</label>
        <input
          className="input-field w-full"
          placeholder={t("students.add.firstNamePlaceholder")}
          value={form.firstName}
          onChange={(event) => onFieldChange("firstName", event.target.value)}
        />
      </div>

      <div className="col-span-2">
        <div className="mb-1 flex items-center justify-between">
          <label className="label">{t("students.add.emailLabel")}</label>
          {emailManuallyEdited && autoEmail && (
            <button
              type="button"
              onClick={onResetEmail}
              className="text-[10px] text-primary-300 transition-colors hover:text-primary-400 hover:underline"
            >
              {t("students.add.revertEmail")}
            </button>
          )}
        </div>
        <input
          className="input-field w-full text-sm"
          type="email"
          placeholder={t("students.add.emailPlaceholder")}
          value={form.email}
          onChange={(event) => onEmailChange(event.target.value)}
        />
        <p className="mt-1 flex items-center gap-1 text-[10px] text-txt-3">
          <Info size={10} />
          {emailManuallyEdited
            ? t("students.add.emailManual")
            : form.email
              ? t("students.add.emailAuto")
              : t("students.add.emailHint")}
        </p>
      </div>

      <div className="col-span-2">
        <label className="label">{t("students.add.passwordLabel")}</label>
        <div className="relative">
          <input
            className="input-field w-full pr-10"
            type={showPw ? "text" : "password"}
            placeholder={t("students.add.passwordPlaceholder")}
            value={form.password}
            onChange={(event) => onFieldChange("password", event.target.value)}
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={onTogglePassword}
            title={showPw ? t("students.add.hidePassword") : t("students.add.showPassword")}
            aria-label={showPw ? t("students.add.hidePassword") : t("students.add.showPassword")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-3 transition-colors hover:text-txt-2"
            tabIndex={-1}
          >
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}


// Modal for manually adding a new student account (assistant-only).
// Email is auto-generated from prezime + smer + broj + godina, but can be overridden.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../../shared/components/ui/forms/Button";
import { UserPlus, X, Check, Info, ChevronDown, Eye, EyeOff } from "../../../shared/components/icons";
import { SMERS, YEARS, generateEmail } from "../../../utils/register";

interface AddStudentForm {
  smer: string;
  indexNumber: string;
  enrollmentYear: string;
  grupa: string;
  lastName: string;
  firstName: string;
  email: string;
  password: string;
}

interface Props {
  saving: boolean;
  onSave: (data: {
    smer: string;
    indexNumber: number;
    enrollmentYear: number;
    lastName: string;
    firstName: string;
    email: string;
    password: string;
    grupa?: number | null;
  }) => void;
  onCancel: () => void;
}

const defaultForm: AddStudentForm = {
  smer: "PR",
  indexNumber: "",
  enrollmentYear: String(new Date().getFullYear()),
  grupa: "",
  lastName: "",
  firstName: "",
  email: "",
  password: "123456",
};

export function AddStudentModal({ saving, onSave, onCancel }: Props) {
  const { t } = useTranslation("subjects");
  const [form, setForm] = useState<AddStudentForm>(defaultForm);
  const [emailManuallyEdited, setEmailManuallyEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);

  const setField = (field: keyof AddStudentForm, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // Auto-regenerate email unless user manually edited it
      if (
        !emailManuallyEdited &&
        ["lastName", "smer", "indexNumber", "enrollmentYear"].includes(field)
      ) {
        const auto = generateEmail(
          field === "lastName" ? value : next.lastName,
          field === "smer" ? value : next.smer,
          field === "indexNumber" ? value : next.indexNumber,
          field === "enrollmentYear" ? value : next.enrollmentYear,
        );
        return { ...next, email: auto };
      }
      return next;
    });
  };

  const setEmailField = (value: string) => {
    setEmailManuallyEdited(true);
    setForm((prev) => ({ ...prev, email: value }));
  };

  const resetEmailToAuto = () => {
    setEmailManuallyEdited(false);
    const auto = generateEmail(
      form.lastName,
      form.smer,
      form.indexNumber,
      form.enrollmentYear,
    );
    setForm((prev) => ({ ...prev, email: auto }));
  };

  const validate = (): string | null => {
    if (!form.lastName.trim()) return t("students.add.errLastName");
    if (!form.firstName.trim()) return t("students.add.errFirstName");
    if (!form.smer.trim()) return t("students.add.errMajor");
    const idx = parseInt(form.indexNumber);
    if (isNaN(idx) || idx < 1 || idx > 300)
      return t("students.add.errIndex");
    const year = parseInt(form.enrollmentYear);
    if (isNaN(year) || year < 2012 || year > new Date().getFullYear())
      return t("students.add.errYear", { max: new Date().getFullYear() });
    if (form.grupa.trim()) {
      const g = parseInt(form.grupa);
      if (isNaN(g) || g < 1 || g > 100) return t("students.add.errGroup");
    }
    if (!form.email.includes("@") || !form.email.includes("."))
      return t("students.add.errEmail");
    if (form.password.length < 6)
      return t("students.add.errPassword");
    return null;
  };

  const handleSubmit = () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    onSave({
      smer: form.smer,
      indexNumber: parseInt(form.indexNumber),
      enrollmentYear: parseInt(form.enrollmentYear),
      lastName: form.lastName.trim(),
      firstName: form.firstName.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      grupa: form.grupa.trim() ? parseInt(form.grupa) : null,
    });
  };

  const autoEmail = generateEmail(
    form.lastName,
    form.smer,
    form.indexNumber,
    form.enrollmentYear,
  );

  return (
    <div className="card border-2 border-primary-200">
      {/* Header with icon, title, and subtitle */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
          <UserPlus size={18} className="text-primary-600" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">
            {t("students.add.title")}
          </h3>
          <p className="text-xs text-primary-600 mt-0.5">
            {t("students.add.subtitle")}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {/* PRVI RED: Smer, Broj indeksa, Godina upisa, Grupa */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="label">{t("students.add.majorLabel")}</label>
            <div className="relative">
              <select
                className="input-field w-full pr-8 appearance-none"
                value={form.smer}
                onChange={(e) => setField("smer", e.target.value)}
              >
                {SMERS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <ChevronDown size={14} />
              </span>
            </div>
          </div>

          <div>
            <label className="label">{t("students.add.indexLabel")}</label>
            <input
              className="input-field w-full"
              type="number"
              min={1}
              max={300}
              placeholder={t("students.add.indexPlaceholder")}
              value={form.indexNumber}
              onChange={(e) => setField("indexNumber", e.target.value)}
            />
          </div>

          <div>
            <label className="label">{t("students.add.yearLabel")}</label>
            <div className="relative">
              <select
                className="input-field w-full pr-8 appearance-none"
                value={form.enrollmentYear}
                onChange={(e) => setField("enrollmentYear", e.target.value)}
              >
                {YEARS.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <ChevronDown size={14} />
              </span>
            </div>
          </div>

          <div>
            <label className="label">{t("students.add.groupLabel")} <span className="text-gray-400 font-normal text-[10px]">{t("students.add.groupOptional")}</span></label>
            <input
              className="input-field w-full"
              type="number"
              min={1}
              max={100}
              placeholder={t("students.add.groupPlaceholder")}
              value={form.grupa}
              onChange={(e) => setField("grupa", e.target.value)}
            />
          </div>
        </div>

        {/* DRUGI RED: Prezime, Ime, Email, Lozinka */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="label">{t("students.add.lastNameLabel")}</label>
            <input
              className="input-field w-full"
              placeholder={t("students.add.lastNamePlaceholder")}
              value={form.lastName}
              onChange={(e) => setField("lastName", e.target.value)}
            />
          </div>

          <div>
            <label className="label">{t("students.add.firstNameLabel")}</label>
            <input
              className="input-field w-full"
              placeholder={t("students.add.firstNamePlaceholder")}
              value={form.firstName}
              onChange={(e) => setField("firstName", e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="label">{t("students.add.emailLabel")}</label>
              {emailManuallyEdited && autoEmail && (
                <button
                  type="button"
                  onClick={resetEmailToAuto}
                  className="text-[10px] text-primary-600 hover:text-primary-700 hover:underline transition-colors"
                >
                  {t("students.add.revertEmail")}
                </button>
              )}
            </div>
            <input
              className="input-field w-full font-mono text-sm"
              type="email"
              placeholder={t("students.add.emailPlaceholder")}
              value={form.email}
              onChange={(e) => setEmailField(e.target.value)}
            />
            <p className="mt-1 text-[10px] text-gray-400 flex items-center gap-1">
              <Info size={10} />
              {emailManuallyEdited
                ? t("students.add.emailManual")
                : form.email
                  ? t("students.add.emailAuto")
                  : t("students.add.emailHint")}
            </p>
          </div>

          <div>
            <label className="label">{t("students.add.passwordLabel")}</label>
            <div className="relative">
              <input
                className="input-field w-full pr-10"
                type={showPw ? "text" : "password"}
                placeholder={t("students.add.passwordPlaceholder")}
                value={form.password}
                onChange={(e) => setField("password", e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                tabIndex={-1}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-2 mt-5 justify-start">
        <Button
          variant="primary"
          onClick={handleSubmit}
          loading={saving}
          icon={<Check size={16} />}
          className="w-1/2 sm:w-auto"
        >
          {saving ? t("students.add.creating") : t("students.add.confirm")}
        </Button>
        <Button
          variant="secondary"
          onClick={onCancel}
          disabled={saving}
          icon={<X size={16} />}
          className="w-1/2 sm:w-auto"
        >
          {t("students.add.cancel")}
        </Button>
      </div>
    </div>
  );
}
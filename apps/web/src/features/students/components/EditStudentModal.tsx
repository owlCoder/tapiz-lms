// Modal for editing a student's name and email.
import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Student } from "../../../shared/models/Student";
import { Edit, X, Check } from "../../../shared/components/icons";

interface Props {
  student: Student;
  saving: boolean;
  onSave: (data: Partial<Student>) => void;
  onCancel: () => void;
}

export function EditStudentModal({ student, saving, onSave, onCancel }: Props) {
  const { t } = useTranslation("subjects");
  const [form, setForm] = useState({
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    smer: student.smer,
    indexNumber: student.indexNumber,
    enrollmentYear: student.enrollmentYear,
    isActive: student.isActive,
    grupa: student.grupa != null ? String(student.grupa) : "",
  });

  const [error, setError] = useState<string | null>(null);

  const set = (field: keyof typeof form, value: string | number | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const validate = (): string | null => {
    if (!form.firstName.trim()) return t("students.edit.errFirstName");
    if (!form.lastName.trim()) return t("students.edit.errLastName");
    if (!form.email.trim()) return t("students.edit.errEmail");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return t("students.edit.errEmailFormat");
    if (!form.smer.trim()) return t("students.edit.errMajor");
    if (!form.indexNumber) return t("students.edit.errIndex");
    if (Number.isNaN(Number(form.indexNumber))) return t("students.edit.errIndexNum");
    if (!form.enrollmentYear) return t("students.edit.errYear");
    if (Number.isNaN(Number(form.enrollmentYear))) return t("students.edit.errYearNum");
    const year = Number(form.enrollmentYear);
    if (year < 2000 || year > new Date().getFullYear()) return t("students.edit.errYearRange");
    if (form.grupa.trim()) {
      const g = Number(form.grupa);
      if (!Number.isInteger(g) || g < 1 || g > 100) return t("students.edit.errGroup");
    }
    return null;
  };

  const handleSubmit = () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    onSave({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      smer: form.smer.trim(),
      indexNumber: Number(form.indexNumber),
      enrollmentYear: Number(form.enrollmentYear),
      isActive: form.isActive,
      grupa: form.grupa.trim() ? Number(form.grupa) : null,
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-300 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onCancel} />
      <div
        className="relative w-full max-w-md p-6"
        style={{ background: "var(--color-ink-100)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)", animation: "var(--animate-scale-in)" }}
      >
        {}
        <div className="flex items-center gap-3 mb-5">
          <div style={{ width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0, background: "var(--color-icon-bg)", border: "1px solid var(--color-border-hi)", color: "var(--color-primary-300)" }}>
            <Edit size={18} />
          </div>
          <div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 700, color: "var(--color-txt-1)" }}>{t("students.edit.title")}</h3>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-3)", marginTop: 2 }}>
              {student.lastName} {student.firstName}
            </p>
          </div>
        </div>

        {}
        {error && (
          <div className="mb-4 p-3" style={{ background: "color-mix(in srgb, var(--color-warn) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--color-warn) 30%, transparent)", color: "var(--color-warn)", fontSize: 13 }}>
            {error}
          </div>
        )}

        {}
        <div className="space-y-3">
          {}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">{t("students.edit.firstNameLabel")}</label>
              <input
                className="input-field w-full"
                value={form.firstName}
                onChange={(e) => set("firstName", e.target.value)}
                placeholder={t("students.edit.firstNameLabel")}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">{t("students.edit.lastNameLabel")}</label>
              <input
                className="input-field w-full"
                value={form.lastName}
                onChange={(e) => set("lastName", e.target.value)}
                placeholder={t("students.edit.lastNameLabel")}
              />
            </div>
          </div>

          {}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">{t("students.edit.emailLabel")}</label>
            <input
              className="input-field w-full font-mono text-sm"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder={t("students.edit.emailPlaceholder")}
              type="email"
            />
          </div>

          {}
          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">{t("students.edit.majorLabel")}</label>
              <input
                className="input-field w-full uppercase"
                value={form.smer}
                onChange={(e) => set("smer", e.target.value.toUpperCase())}
                placeholder={t("students.edit.majorPlaceholder")}
                maxLength={10}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">{t("students.edit.indexLabel")}</label>
              <input
                className="input-field w-full"
                value={form.indexNumber}
                onChange={(e) => set("indexNumber", e.target.value)}
                type="number"
                placeholder={t("students.edit.indexPlaceholder")}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">{t("students.edit.yearLabel")}</label>
              <input
                className="input-field w-full"
                value={form.enrollmentYear}
                onChange={(e) => set("enrollmentYear", e.target.value)}
                type="number"
                placeholder={t("students.edit.yearPlaceholder")}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">{t("students.edit.groupLabel")}</label>
              <input
                className="input-field w-full"
                value={form.grupa}
                onChange={(e) => set("grupa", e.target.value)}
                type="number"
                min="1"
                max="100"
                placeholder={t("students.edit.groupPlaceholder")}
              />
            </div>
          </div>

          {}
          <div className="flex items-center justify-between py-2.5 px-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }}>
            <div>
              <p style={{ fontSize: 13, fontWeight: 500, color: "var(--color-txt-1)" }}>{t("students.edit.accountStatus")}</p>
              <p style={{ fontSize: 11, color: "var(--color-txt-3)", marginTop: 2 }}>
                {form.isActive ? t("students.edit.canLogin") : t("students.edit.accessBlocked")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => set("isActive", !form.isActive)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                form.isActive ? "bg-primary-600" : "bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                  form.isActive ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        {}
        <div className="flex gap-2 mt-5">
          <Button variant="secondary" fullWidth onClick={onCancel} disabled={saving} icon={<X size={16} />}>
            {t("students.edit.cancel")}
          </Button>
          <Button variant="primary" fullWidth onClick={handleSubmit} loading={saving} icon={<Check size={16} />}>
            {t("students.edit.save")}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

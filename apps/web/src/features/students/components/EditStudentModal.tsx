// Side panel for editing a student's name, academic fields and account status.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { Student } from "../../../shared/models/Student";
import { Edit, X, Check } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";

interface Props {
  /** The student being edited; null while the panel animates closed. */
  student: Student | null;
  isOpen: boolean;
  saving: boolean;
  onSave: (data: Partial<Student>) => void;
  onCancel: () => void;
}

type EditForm = {
  firstName: string;
  lastName: string;
  email: string;
  smer: string;
  indexNumber: string | number;
  enrollmentYear: string | number;
  isActive: boolean;
  grupa: string;
};

function toForm(student: Student): EditForm {
  return {
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    smer: student.smer,
    indexNumber: student.indexNumber,
    enrollmentYear: student.enrollmentYear,
    isActive: student.isActive,
    grupa: student.grupa != null ? String(student.grupa) : "",
  };
}

const EMPTY_FORM: EditForm = {
  firstName: "",
  lastName: "",
  email: "",
  smer: "",
  indexNumber: "",
  enrollmentYear: "",
  isActive: true,
  grupa: "",
};

export function EditStudentModal({ student, isOpen, saving, onSave, onCancel }: Props) {
  const { t } = useTranslation("subjects");
  const [form, setForm] = useState<EditForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  // Keep the last student we rendered so the panel can finish its close animation
  // even after the page clears the selection.
  const [activeStudent, setActiveStudent] = useState<Student | null>(student);

  // Hydrate the form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen && student) {
      setActiveStudent(student);
      setForm(toForm(student));
      setError(null);
    }
  }

  const set = (field: keyof EditForm, value: string | number | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const validate = (): string | null => {
    if (!String(form.firstName).trim()) return t("students.edit.errFirstName");
    if (!String(form.lastName).trim()) return t("students.edit.errLastName");
    if (!String(form.email).trim()) return t("students.edit.errEmail");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return t("students.edit.errEmailFormat");
    if (!String(form.smer).trim()) return t("students.edit.errMajor");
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
      firstName: String(form.firstName).trim(),
      lastName: String(form.lastName).trim(),
      email: form.email.trim(),
      smer: form.smer.trim(),
      indexNumber: Number(form.indexNumber),
      enrollmentYear: Number(form.enrollmentYear),
      isActive: form.isActive,
      grupa: form.grupa.trim() ? Number(form.grupa) : null,
    });
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={t("students.edit.title")}
      subtitle={activeStudent ? `${activeStudent.lastName} ${activeStudent.firstName}` : undefined}
      icon={<Edit size={18} className="text-primary-300" />}
      closeLabel={t("students.edit.cancel")}
      footer={
        <div className="flex gap-2">
          <Button variant="primary" fullWidth onClick={handleSubmit} loading={saving} icon={<Check size={16} />}>
            {t("students.edit.save")}
          </Button>
          <Button variant="secondary" fullWidth onClick={onCancel} disabled={saving} icon={<X size={16} />}>
            {t("students.edit.cancel")}
          </Button>
        </div>
      }
    >
      <FormError message={error} className="mb-4" />

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-txt-2 mb-1">{t("students.edit.firstNameLabel")}</label>
            <input
              className="input-field w-full"
              value={form.firstName}
              onChange={(e) => set("firstName", e.target.value)}
              placeholder={t("students.edit.firstNameLabel")}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-txt-2 mb-1">{t("students.edit.lastNameLabel")}</label>
            <input
              className="input-field w-full"
              value={form.lastName}
              onChange={(e) => set("lastName", e.target.value)}
              placeholder={t("students.edit.lastNameLabel")}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-txt-2 mb-1">{t("students.edit.emailLabel")}</label>
          <input
            className="input-field w-full font-mono text-sm"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder={t("students.edit.emailPlaceholder")}
            type="email"
          />
        </div>

        <div className="grid grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-txt-2 mb-1">{t("students.edit.majorLabel")}</label>
            <input
              className="input-field w-full uppercase"
              value={form.smer}
              onChange={(e) => set("smer", e.target.value.toUpperCase())}
              placeholder={t("students.edit.majorPlaceholder")}
              maxLength={10}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-txt-2 mb-1">{t("students.edit.indexLabel")}</label>
            <input
              className="input-field w-full"
              value={form.indexNumber}
              onChange={(e) => set("indexNumber", e.target.value)}
              type="number"
              placeholder={t("students.edit.indexPlaceholder")}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-txt-2 mb-1">{t("students.edit.yearLabel")}</label>
            <input
              className="input-field w-full"
              value={form.enrollmentYear}
              onChange={(e) => set("enrollmentYear", e.target.value)}
              type="number"
              placeholder={t("students.edit.yearPlaceholder")}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-txt-2 mb-1">{t("students.edit.groupLabel")}</label>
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

        <div className="flex items-center justify-between rounded-md border border-border bg-ink-300 px-3 py-2.5">
          <div>
            <p className="text-[13px] font-medium text-txt-1">{t("students.edit.accountStatus")}</p>
            <p className="mt-0.5 text-[11px] text-txt-3">
              {form.isActive ? t("students.edit.canLogin") : t("students.edit.accessBlocked")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => set("isActive", !form.isActive)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none ${
              form.isActive ? "bg-primary-600" : "bg-ink-200"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-ink-100 shadow transition-transform duration-200 ${
                form.isActive ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>
    </SidePanel>
  );
}

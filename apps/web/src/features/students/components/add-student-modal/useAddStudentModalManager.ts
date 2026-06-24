import { useState } from "react";
import { generateEmail } from "../../../../utils/register";
import type { AddStudentForm, AddStudentPayload } from "./types";
import { createDefaultForm, getAutoEmail, toPayload } from "./utils";

interface UseAddStudentModalManagerParams {
  onSave: (data: AddStudentPayload) => void;
  t: (key: string, params?: Record<string, unknown>) => string;
}

export function useAddStudentModalManager({ onSave, t }: UseAddStudentModalManagerParams) {
  const [form, setForm] = useState<AddStudentForm>(createDefaultForm());
  const [emailManuallyEdited, setEmailManuallyEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);

  const setField = (field: keyof AddStudentForm, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (!emailManuallyEdited && ["lastName", "smer", "indexNumber", "enrollmentYear"].includes(field)) {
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
    setForm((prev) => ({ ...prev, email: getAutoEmail(prev) }));
  };

  const validate = (): string | null => {
    if (!form.lastName.trim()) return t("students.add.errLastName");
    if (!form.firstName.trim()) return t("students.add.errFirstName");
    if (!form.smer.trim()) return t("students.add.errMajor");
    const idx = parseInt(form.indexNumber, 10);
    if (isNaN(idx) || idx < 1 || idx > 300) return t("students.add.errIndex");
    const year = parseInt(form.enrollmentYear, 10);
    const maxYear = new Date().getFullYear();
    if (isNaN(year) || year < 2012 || year > maxYear) return t("students.add.errYear", { max: maxYear });
    if (form.grupa.trim()) {
      const g = parseInt(form.grupa, 10);
      if (isNaN(g) || g < 1 || g > 100) return t("students.add.errGroup");
    }
    if (!form.email.includes("@") || !form.email.includes(".")) return t("students.add.errEmail");
    if (form.password.length < 8) return t("students.add.errPassword");
    return null;
  };

  const submit = () => {
    const nextError = validate();
    if (nextError) {
      setError(nextError);
      return;
    }
    setError(null);
    onSave(toPayload(form));
  };

  const reset = () => {
    setForm(createDefaultForm());
    setEmailManuallyEdited(false);
    setError(null);
    setShowPw(false);
  };

  return {
    form,
    error,
    showPw,
    emailManuallyEdited,
    autoEmail: getAutoEmail(form),
    setShowPw,
    setField,
    setEmailField,
    resetEmailToAuto,
    submit,
    reset,
  };
}

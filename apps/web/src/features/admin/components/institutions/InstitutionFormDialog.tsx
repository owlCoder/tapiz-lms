import { Input, Layers, University } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FormDialog } from "../../../../shared/components/ui/FormDialog";
import type { InstitutionDialog, InstitutionForm } from "./institutionTypes";

interface InstitutionFormDialogProps {
  dialog: InstitutionDialog;
  form: InstitutionForm;
  onChange: (form: InstitutionForm) => void;
  saving: boolean;
  failed: boolean;
  onSubmit: () => void;
  onClose: () => void;
}

const TITLE_KEYS = {
  createUniversity: "shared.forms.newUniversity",
  editUniversity: "universities.editTitle",
  createFaculty: "shared.forms.newFaculty",
  editFaculty: "faculties.editTitle",
  createDepartment: "departments.formNewDept",
  editDepartment: "departments.editDeptTitle",
  createChair: "departments.formNewChair",
  editChair: "departments.editChairTitle",
} as const;

export function InstitutionFormDialog({ dialog, form, onChange, saving, failed, onSubmit, onClose }: InstitutionFormDialogProps) {
  const { t } = useNamespace("admin");
  const { t: tc } = useTranslation("common");
  const isUniversity = dialog.type === "createUniversity" || dialog.type === "editUniversity";
  const isFaculty = dialog.type === "createFaculty" || dialog.type === "editFaculty";
  // Departments and chairs may go without a short name.
  const needsShortName = isUniversity || isFaculty;
  const placeholders = isUniversity
    ? { name: t("shared.placeholders.university"), shortName: t("shared.placeholders.universityShort") }
    : isFaculty
      ? { name: t("shared.placeholders.faculty"), shortName: t("shared.placeholders.facultyShort") }
      : { name: undefined, shortName: undefined };
  const label = "block text-xs font-semibold text-txt-2";

  return (
    <FormDialog
      title={t(TITLE_KEYS[dialog.type])}
      icon={isUniversity || isFaculty ? <University size={18} /> : <Layers size={18} />}
      saveLabel={tc("common.save")}
      cancelLabel={tc("common.cancel")}
      saving={saving}
      disabled={!form.name.trim() || (needsShortName && !form.shortName.trim())}
      error={failed ? t("shared.errors.saveError") : null}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <label className={label}>
        {t("shared.fields.name")}
        <Input className="mt-1.5" value={form.name} placeholder={placeholders.name} onChange={(e) => onChange({ ...form, name: e.target.value })} />
      </label>
      <label className={label}>
        {needsShortName ? t("shared.fields.shortName") : t("departments.shortNameLabel")}
        <Input className="mt-1.5" value={form.shortName} placeholder={placeholders.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} />
      </label>
      {isUniversity && (
        <label className={label}>
          {t("shared.fields.city")}
          <Input className="mt-1.5" value={form.city} placeholder={t("shared.placeholders.city")} onChange={(e) => onChange({ ...form, city: e.target.value })} />
        </label>
      )}
    </FormDialog>
  );
}

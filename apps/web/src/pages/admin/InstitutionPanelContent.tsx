import type { Dispatch, SetStateAction } from "react";
import type { TFunction } from "i18next";
import { FormError } from "@tapizlabs/ui";
import {
  FacultyLogoFormCell,
  Field,
  adminInputClass as iS,
  type Chair,
  type Department,
  type Faculty,
  type University,
} from "../../features/admin";

export type UniversityForm = { name: string; shortName: string; city: string };
export type FacultyForm = { name: string; shortName: string };
export type DepartmentForm = { name: string; shortName: string };

export type PanelMode =
  | { type: "createUniversity" }
  | { type: "editUniversity"; u: University }
  | { type: "createFaculty"; universityId: number }
  | { type: "editFaculty"; f: Faculty }
  | { type: "logoFaculty"; f: Faculty }
  | { type: "newDept"; facultyId: number }
  | { type: "editDept"; item: Department }
  | { type: "newChair"; departmentId: number }
  | { type: "editChair"; item: Chair }
  | null;

interface InstitutionPanelContentProps {
  panel: PanelMode;
  isUniversityForm: boolean;
  isFacultyForm: boolean;
  isFacultyLogo: boolean;
  isDeptForm: boolean;
  univForm: UniversityForm;
  setUnivForm: Dispatch<SetStateAction<UniversityForm>>;
  facForm: FacultyForm;
  setFacForm: Dispatch<SetStateAction<FacultyForm>>;
  deptForm: DepartmentForm;
  setDeptForm: Dispatch<SetStateAction<DepartmentForm>>;
  saveError: boolean;
  onClose: () => void;
  t: TFunction<"admin", undefined>;
}

export function InstitutionPanelContent({
  panel,
  isUniversityForm,
  isFacultyForm,
  isFacultyLogo,
  isDeptForm,
  univForm,
  setUnivForm,
  facForm,
  setFacForm,
  deptForm,
  setDeptForm,
  saveError,
  onClose,
  t,
}: InstitutionPanelContentProps) {
  return (
    <>
      {isUniversityForm && (
        <div className="space-y-4">
          <Field label={t("shared.fields.name")}>
            <input className={iS} value={univForm.name} onChange={(e) => setUnivForm({ ...univForm, name: e.target.value })} placeholder={t("shared.placeholders.university")} />
          </Field>
          <Field label={t("shared.fields.shortName")}>
            <input className={iS} value={univForm.shortName} onChange={(e) => setUnivForm({ ...univForm, shortName: e.target.value })} placeholder={t("shared.placeholders.universityShort")} />
          </Field>
          <Field label={t("shared.fields.city")}>
            <input className={iS} value={univForm.city} onChange={(e) => setUnivForm({ ...univForm, city: e.target.value })} placeholder={t("shared.placeholders.city")} />
          </Field>
          <FormError message={saveError ? t("shared.errors.createError") : null} />
        </div>
      )}
      {isFacultyForm && (
        <div className="space-y-4">
          <Field label={t("shared.fields.name")}>
            <input className={iS} value={facForm.name} onChange={(e) => setFacForm({ ...facForm, name: e.target.value })} />
          </Field>
          <Field label={t("shared.fields.shortName")}>
            <input className={iS} value={facForm.shortName} onChange={(e) => setFacForm({ ...facForm, shortName: e.target.value })} />
          </Field>
          <FormError message={saveError ? t("shared.errors.createError") : null} />
        </div>
      )}
      {isFacultyLogo && panel?.type === "logoFaculty" && (
        <FacultyLogoFormCell facultyId={panel.f.id} currentLogoUrl={panel.f.logoUrl ?? null} onClose={onClose} />
      )}
      {isDeptForm && (
        <div className="space-y-4">
          <Field label={t("departments.nameLabel")}>
            <input className={iS} value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} placeholder={t("departments.nameLabel")} />
          </Field>
          <Field label={t("departments.shortNameLabel")}>
            <input className={iS} value={deptForm.shortName} onChange={(e) => setDeptForm({ ...deptForm, shortName: e.target.value })} placeholder={t("departments.shortNameLabel")} />
          </Field>
        </div>
      )}
    </>
  );
}

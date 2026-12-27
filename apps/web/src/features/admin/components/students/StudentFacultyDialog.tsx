import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BaseModal, Button, Check, FormError, InfoBanner, University, Select, X } from "@tapizlabs/ui";
import { adminService } from "@tapizlabs/sdk/admin";
import { useFacultiesByUniversity, useUniversities } from "../../hooks";
import type { StudentRow } from "./studentTypes";

interface StudentFacultyDialogProps {
  student: StudentRow;
  onClose: () => void;
}

/** Moves one student to another faculty, with the warning about enrolments. Mounted only while open. */
export function StudentFacultyDialog({ student, onClose }: StudentFacultyDialogProps) {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [universityId, setUniversityId] = useState<number | "">(student.universityId ?? "");
  const [facultyId, setFacultyId] = useState<number | "">(student.facultyId ?? "");
  const { data: universities = [] } = useUniversities();
  const { data: faculties = [] } = useFacultiesByUniversity(universityId || null);

  const save = useMutation({
    mutationFn: () => adminService.updateStudentFaculty(student.id, universityId || null, facultyId || null),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "students"] });
      onClose();
    },
  });

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={`${student.firstName} ${student.lastName}`}
      subtitle={t("shared.actions.faculty")}
      icon={<University size={18} />}
      footer={
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={onClose}>{tc("common.cancel")}</Button>
          <Button icon={<Check size={14} />} onClick={() => save.mutate()} loading={save.isPending}>{t("shared.actions.change")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <InfoBanner variant="warn" text={t("shared.errors.enrollmentWarn")} />
        <label className="block text-xs font-semibold text-txt-2">
          {t("shared.fields.university")}
          <Select className="mt-1.5 w-full" value={universityId} onChange={(e) => { setUniversityId(e.target.value ? Number(e.target.value) : ""); setFacultyId(""); }}>
            <option value="">{t("shared.options.noLink")}</option>
            {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} - {u.name}</option>)}
          </Select>
        </label>
        {universityId ? (
          <label className="block text-xs font-semibold text-txt-2">
            {t("shared.fields.faculty")}
            <Select className="mt-1.5 w-full" value={facultyId} onChange={(e) => setFacultyId(e.target.value ? Number(e.target.value) : "")}>
              <option value="">{t("shared.options.noFaculty")}</option>
              {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} - {f.name}</option>)}
            </Select>
          </label>
        ) : null}
        <FormError message={save.isError ? t("shared.errors.createErrorCheck") : null} />
      </div>
    </BaseModal>
  );
}

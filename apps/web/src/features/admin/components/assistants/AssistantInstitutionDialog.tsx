import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BaseModal, Button, Check, FormError, University, Select, X } from "@tapizlabs/ui";
import { adminService } from "@tapizlabs/sdk/admin";
import { useFacultiesByUniversity, useUniversities } from "../../hooks";
import type { AssistantRow } from "./assistantTypes";

interface AssistantInstitutionDialogProps {
  assistant: AssistantRow;
  onClose: () => void;
}

/** Links one teaching account to a university and faculty. Mounted only while open. */
export function AssistantInstitutionDialog({ assistant, onClose }: AssistantInstitutionDialogProps) {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [universityId, setUniversityId] = useState<number | "">(assistant.universityId ?? "");
  const [facultyId, setFacultyId] = useState<number | "">(assistant.facultyId ?? "");
  const { data: universities = [] } = useUniversities();
  const { data: faculties = [] } = useFacultiesByUniversity(universityId || null);

  const save = useMutation({
    mutationFn: () => adminService.updateAssistantInstitution(assistant.id, { universityId: universityId || null, facultyId: facultyId || null, departmentId: null, chairId: null }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "assistants"] });
      onClose();
    },
  });

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={`${assistant.firstName} ${assistant.lastName}`}
      subtitle={t("shared.actions.institution")}
      icon={<University size={18} />}
      footer={
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={onClose}>{tc("common.cancel")}</Button>
          <Button icon={<Check size={14} />} onClick={() => save.mutate()} loading={save.isPending}>{tc("common.save")}</Button>
        </>
      }
    >
      <div className="space-y-4">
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

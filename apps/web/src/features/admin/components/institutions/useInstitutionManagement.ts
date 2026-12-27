import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import type { InstitutionConfirm, InstitutionDialog, InstitutionForm } from "./institutionTypes";

const EMPTY_FORM: InstitutionForm = { name: "", shortName: "", city: "" };

function formFor(dialog: InstitutionDialog): InstitutionForm {
  switch (dialog.type) {
    case "editUniversity":
      return { name: dialog.university.name, shortName: dialog.university.shortName, city: dialog.university.city ?? "" };
    case "editFaculty":
      return { ...EMPTY_FORM, name: dialog.faculty.name, shortName: dialog.faculty.shortName };
    case "editDepartment":
      return { ...EMPTY_FORM, name: dialog.department.name, shortName: dialog.department.shortName ?? "" };
    case "editChair":
      return { ...EMPTY_FORM, name: dialog.chair.name, shortName: dialog.chair.shortName ?? "" };
    default:
      return EMPTY_FORM;
  }
}

function save(dialog: InstitutionDialog, form: InstitutionForm): Promise<unknown> {
  const name = form.name.trim();
  const shortName = form.shortName.trim();
  const university = { name, shortName, city: form.city.trim() || null };
  const unit = { name, shortName: shortName || undefined };
  switch (dialog.type) {
    case "createUniversity":
      return adminService.createUniversity(university);
    case "editUniversity":
      return adminService.updateUniversity(dialog.university.id, university);
    case "createFaculty":
      return adminService.createFaculty({ universityId: dialog.universityId, name, shortName });
    case "editFaculty":
      return adminService.updateFaculty(dialog.faculty.id, { name, shortName });
    case "createDepartment":
      return adminService.createDepartment({ facultyId: dialog.facultyId, ...unit });
    case "editDepartment":
      return adminService.updateDepartment(dialog.department.id, unit);
    case "createChair":
      return adminService.createChair({ departmentId: dialog.departmentId, ...unit });
    case "editChair":
      return adminService.updateChair(dialog.chair.id, unit);
  }
}

function apply(target: InstitutionConfirm): Promise<unknown> {
  switch (target.type) {
    case "deleteUniversity":
      return adminService.deleteUniversity(target.university.id);
    case "deleteFaculty":
      return adminService.deleteFaculty(target.faculty.id);
    case "archiveDepartment":
      return adminService.archiveDepartment(target.department.id, !target.department.isActive);
    case "archiveChair":
      return adminService.archiveChair(target.chair.id, !target.chair.isActive);
  }
}

/** Dialog state and writes for universities, faculties, departments and chairs. */
export function useInstitutionManagement(onConfirmError: (error: unknown) => void) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<InstitutionDialog | null>(null);
  const [form, setForm] = useState<InstitutionForm>(EMPTY_FORM);
  const [confirmTarget, setConfirmTarget] = useState<InstitutionConfirm | null>(null);

  const refresh = () =>
    Promise.all(
      ["universities", "faculties", "departments", "chairs"].map((key) =>
        queryClient.invalidateQueries({ queryKey: ["admin", key] }),
      ),
    );

  const saveMutation = useMutation({
    mutationFn: ({ target, values }: { target: InstitutionDialog; values: InstitutionForm }) => save(target, values),
    onSuccess: () => {
      void refresh();
      setDialog(null);
    },
  });
  const confirmMutation = useMutation({
    mutationFn: apply,
    onSuccess: () => {
      void refresh();
      setConfirmTarget(null);
    },
    onError: (error: unknown) => {
      setConfirmTarget(null);
      onConfirmError(error);
    },
  });

  return {
    dialog,
    form,
    setForm,
    openDialog: (next: InstitutionDialog) => {
      saveMutation.reset();
      setForm(formFor(next));
      setDialog(next);
    },
    closeDialog: () => setDialog(null),
    submit: () => dialog && saveMutation.mutate({ target: dialog, values: form }),
    saving: saveMutation.isPending,
    saveFailed: saveMutation.isError,
    confirmTarget,
    confirm: setConfirmTarget,
    cancelConfirm: () => setConfirmTarget(null),
    runConfirm: () => confirmTarget && confirmMutation.mutate(confirmTarget),
    confirming: confirmMutation.isPending,
  };
}

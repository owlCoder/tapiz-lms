import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BaseModal, Book, Button, Grid, Input, Layers, Plus, Users, useToast } from "@tapizlabs/ui";
import { useDepartmentUsage } from "../../features/admin";
import { useFacultyScope } from "../../shared/faculty-switcher/useFacultyScope";
import {
  AssignList,
  DepartmentChairs,
  DepartmentList,
  DepartmentSubjects,
  DepartmentSummary,
  FMDepartmentQuotaPanel,
  facultyManagerService,
  type FMChair,
  type FMDepartment,
  type FMDepartmentAssistantRow,
  type FMDepartmentSubject,
} from "../../features/facultyManager";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { FormDialog } from "../../shared/components/ui/FormDialog";
import {
  FMDepartmentsDeleteDialog,
  EMPTY_NAME_FORM,
  useFMDepartmentsPageActions,
} from "./fm-departments-page";

export default function FMDepartmentsPage() {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { facultyId } = useFacultyScope();
  const [quotaTarget, setQuotaTarget] = useState<FMDepartment | null>(null);

  const { data: departments = [], isLoading: loadingDepartments } = useQuery<FMDepartment[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((response) => response.data),
  });
  const actions = useFMDepartmentsPageActions({ queryClient, firstDepartmentId: departments[0]?.id ?? null });
  const usage = useDepartmentUsage(facultyId);

  const { data: chairs = [] } = useQuery<FMChair[]>({
    queryKey: ["fm", "chairs", actions.selectedDept],
    queryFn: () => facultyManagerService.getChairs(actions.selectedDept!).then((response) => response.data),
    enabled: actions.selectedDept != null,
  });

  const { data: allAssistants = [] } = useQuery<FMDepartmentAssistantRow[]>({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((response) => response.data),
  });

  const { data: allSubjects = [] } = useQuery<FMDepartmentSubject[]>({
    queryKey: ["fm", "subjects"],
    queryFn: () => facultyManagerService.getDepartmentSubjects().then((response) => response.data),
  });

  const selectedDeptObj = departments.find((department) => department.id === actions.selectedDept);
  const selectedChairObj = chairs.find((chair) => chair.id === actions.selectedChair);
  const subjectsDept = actions.subjectsDeptTarget;
  const usageByDept = new Map((usage.data ?? []).map((row) => [row.departmentId, row]));
  const studentsByDept = new Map((usage.data ?? []).map((row) => [row.departmentId, row.activeStudentCount]));
  const staffByChair = new Map<number, number>();
  for (const person of allAssistants) if (person.chairId != null) staffByChair.set(person.chairId, (staffByChair.get(person.chairId) ?? 0) + 1);

  // One dialog serves all four cases; which one is open decides the words and the request.
  const nameDialog = actions.showDeptCreate
    ? { title: t("departments.newDept"), subtitle: t("departments.newDeptSubtitle"), chair: false, mutation: actions.createDeptMutation, close: () => actions.setShowDeptCreate(false) }
    : actions.editDeptTarget
      ? { title: t("departments.formEditDept", { name: actions.editDeptTarget.name }), subtitle: t("fm.departments.editDeptSubtitle"), chair: false, mutation: actions.updateDeptMutation, close: () => actions.setEditDeptTarget(null) }
      : actions.showChairCreate
        ? { title: t("departments.newChair"), subtitle: t("departments.newChairSubtitle"), chair: true, mutation: actions.createChairMutation, close: () => actions.setShowChairCreate(false) }
        : actions.editChairTarget
          ? { title: t("departments.formEditChair", { name: actions.editChairTarget.name }), subtitle: t("fm.departments.editChairSubtitle"), chair: true, mutation: actions.updateChairMutation, close: () => actions.setEditChairTarget(null) }
          : null;
  const nameForm = nameDialog?.chair ? actions.chairForm : actions.deptForm;
  const setNameForm = nameDialog?.chair ? actions.setChairForm : actions.setDeptForm;

  return (
    <div className="flex flex-col gap-4">
      <ScreenTitle title={t("departments.title")} subtitle={t("departments.subtitle")}>
        <Button
          variant="primary"
          icon={<Plus size={14} />}
          onClick={() => {
            actions.setDeptForm(EMPTY_NAME_FORM);
            actions.setShowDeptCreate(true);
          }}
        >
          {t("fm.departments.toggleOpenDept")}
        </Button>
      </ScreenTitle>

      <div className="grid items-start gap-3 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div data-help="list" className={`min-w-0 ${actions.pickedDept == null ? "" : "hidden lg:block"}`}>
          <DepartmentList departments={departments} students={studentsByDept} selectedId={actions.selectedDept} loading={loadingDepartments} onSelect={actions.handleSelectDepartment} />
        </div>
        {selectedDeptObj ? (
          <div className={`min-w-0 flex-col gap-3 ${actions.pickedDept == null ? "hidden lg:flex" : "flex"}`}>
            <DepartmentSummary
              department={selectedDeptObj}
              usage={usageByDept.get(selectedDeptObj.id)}
              onBack={() => actions.setSelectedDept(null)}
              onEdit={() => actions.openEditDept(selectedDeptObj)}
              onQuota={() => setQuotaTarget(selectedDeptObj)}
              onDelete={() => actions.setDeleteTarget({ type: "dept", item: selectedDeptObj })}
            />
            <div className="grid items-start gap-3 xl:grid-cols-2">
              <DepartmentChairs
                chairs={chairs}
                staff={staffByChair}
                onAdd={() => { actions.setChairForm(EMPTY_NAME_FORM); actions.setShowChairCreate(true); }}
                onStaff={actions.setSelectedChair}
                onEdit={actions.openEditChair}
                onDelete={(chair) => actions.setDeleteTarget({ type: "chair", item: chair })}
              />
              <DepartmentSubjects
                subjects={allSubjects.filter((x) => x.departmentId === selectedDeptObj.id).map((x) => ({ id: x.id, title: x.name, meta: x.code }))}
                onAssign={() => actions.setSubjectsDeptTarget(selectedDeptObj)}
              />
            </div>
          </div>
        ) : null}
      </div>

      {nameDialog ? (
        <FormDialog
          title={nameDialog.title}
          subtitle={nameDialog.subtitle}
          icon={nameDialog.chair ? <Layers size={18} /> : <Grid size={18} />}
          saveLabel={t("departments.saveLabel")}
          cancelLabel={t("departments.cancelLabel")}
          saving={nameDialog.mutation.isPending}
          disabled={!nameForm.name.trim()}
          onSubmit={() => nameDialog.mutation.mutate()}
          onClose={() => { nameDialog.close(); setNameForm(EMPTY_NAME_FORM); }}
        >
          <label className="block text-xs font-semibold text-txt-2">
            {t("departments.nameLabel")}
            <Input className="mt-1.5" value={nameForm.name} onChange={(e) => setNameForm({ ...nameForm, name: e.target.value })} />
          </label>
          <label className="block text-xs font-semibold text-txt-2">
            {t("departments.shortNameLabel")}
            <Input className="mt-1.5" value={nameForm.shortName} onChange={(e) => setNameForm({ ...nameForm, shortName: e.target.value })} />
          </label>
        </FormDialog>
      ) : null}

      <FMDepartmentsDeleteDialog
        deleteTarget={actions.deleteTarget}
        loading={actions.deleteDeptMutation.isPending || actions.deleteChairMutation.isPending}
        onConfirm={actions.handleDelete}
        onCancel={() => actions.setDeleteTarget(null)}
      />

      <FMDepartmentQuotaPanel
        departmentId={quotaTarget?.id ?? null}
        departmentName={quotaTarget?.shortName ?? quotaTarget?.name ?? ""}
        onClose={() => setQuotaTarget(null)}
        onSaved={() => { setQuotaTarget(null); void usage.refetch(); showToast(t("fm.departments.quota.toastSaved"), true); }}
      />

      <BaseModal
        isOpen={subjectsDept != null}
        onClose={() => actions.setSubjectsDeptTarget(null)}
        title={t("fm.departments.subjectAssignment.title")}
        subtitle={t("fm.departments.subjectAssignment.subtitle", { name: subjectsDept?.shortName ?? subjectsDept?.name ?? "" })}
        icon={<Book size={18} />}
        size="2xl"
        xShown
        closeLabel={t("departments.cancelLabel")}
      >
        {subjectsDept ? (
          <AssignList
            searchPlaceholder={t("fm.departments.subjectAssignment.searchPlaceholder")}
            assignedTitle={t("fm.departments.subjectAssignment.assigned")}
            availableTitle={t("fm.departments.subjectAssignment.available")}
            emptyLabel={t("fm.departments.subjectAssignment.empty")}
            noOptionsLabel={t("fm.departments.subjectAssignment.noOptions")}
            addLabel={t("shared.actions.add")}
            removeLabel={t("fm.departments.subjectAssignment.unassign")}
            assigned={allSubjects.filter((x) => x.departmentId === subjectsDept.id).map((x) => ({ id: x.id, title: x.name, meta: x.code }))}
            candidates={allSubjects.filter((x) => x.departmentId !== subjectsDept.id).map((x) => ({ id: x.id, title: x.name, meta: x.code }))}
            busy={actions.assignSubjectMutation.isPending}
            onAssign={(subjectId) => actions.assignSubjectMutation.mutate({ subjectId, departmentId: subjectsDept.id })}
            onRemove={(subjectId) => actions.assignSubjectMutation.mutate({ subjectId, departmentId: null })}
          />
        ) : null}
      </BaseModal>

      <BaseModal
        isOpen={actions.selectedChair != null && actions.selectedDept != null}
        onClose={() => actions.setSelectedChair(null)}
        title={t("fm.departments.chairAssistants.title")}
        subtitle={selectedChairObj?.shortName ?? selectedChairObj?.name ?? ""}
        icon={<Users size={18} />}
        size="2xl"
        xShown
        closeLabel={t("departments.cancelLabel")}
      >
        {actions.selectedChair && actions.selectedDept ? (
          <AssignList
            searchPlaceholder={t("fm.departments.chairAssistants.searchPlaceholder")}
            assignedTitle={t("fm.departments.chairAssistants.assigned")}
            availableTitle={t("fm.departments.chairAssistants.available")}
            emptyLabel={t("fm.departments.chairAssistants.empty")}
            noOptionsLabel={t("fm.departments.chairAssistants.noOptions")}
            addLabel={t("shared.actions.add")}
            removeLabel={t("fm.departments.chairAssistants.unassign")}
            assigned={allAssistants.filter((a) => a.chairId === actions.selectedChair).map((a) => ({ id: a.id, title: `${a.firstName} ${a.lastName}`, meta: a.email }))}
            candidates={allAssistants.filter((a) => a.chairId !== actions.selectedChair).map((a) => ({ id: a.id, title: `${a.firstName} ${a.lastName}`, meta: a.email }))}
            busy={actions.assignMutation.isPending || actions.unassignMutation.isPending}
            onAssign={(assistantId) => actions.assignMutation.mutate({ chairId: actions.selectedChair!, assistantId, departmentId: actions.selectedDept! })}
            onRemove={(assistantId) => actions.unassignMutation.mutate({ chairId: actions.selectedChair!, assistantId })}
          />
        ) : null}
      </BaseModal>
    </div>
  );
}

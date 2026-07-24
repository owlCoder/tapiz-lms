import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SectionHeader } from "../../features/dashboard";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { Button } from "@tapizlabs/ui";
import { SidePanel, useToast } from "@tapizlabs/ui";
import { Grid, Plus, Check, X, Edit, Book, Users } from "@tapizlabs/ui";
import { InfoBanner, Field, adminInputClass as iS } from "../../features/admin";
import {
  FMChairAssistantsPanel,
  FMChairsTable,
  FMDepartmentsTable,
  FMDepartmentQuotaPanel,
  FMSubjectDepartmentPanel,
  facultyManagerService,
  type FMChair,
  type FMDepartment,
  type FMDepartmentAssistantRow,
  type FMDepartmentSubject,
} from "../../features/facultyManager";
import {
  FMDepartmentsDeleteDialog,
  EMPTY_NAME_FORM,
  useFMDepartmentsPageActions,
} from "./fm-departments-page";

export default function FMDepartmentsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const actions = useFMDepartmentsPageActions({ queryClient });
  const [quotaTarget, setQuotaTarget] = useState<FMDepartment | null>(null);
  const [deptQuery, setDeptQuery] = useState("");
  const [chairQuery, setChairQuery] = useState("");

  const { data: departments = [], isLoading: loadingDepartments } = useQuery<FMDepartment[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((response) => response.data),
  });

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

  const matches = (needle: string, ...fields: (string | null | undefined)[]) =>
    fields.some((field) => field?.toLowerCase().includes(needle));

  const filteredChairs = useMemo(() => {
    const needle = chairQuery.trim().toLowerCase();
    if (!needle) return chairs;
    return chairs.filter((chair) => matches(needle, chair.name, chair.shortName));
  }, [chairs, chairQuery]);

  const filteredDepartments = useMemo(() => {
    const needle = deptQuery.trim().toLowerCase();
    if (!needle) return departments;
    return departments.filter((dept) => matches(needle, dept.name, dept.shortName));
  }, [departments, deptQuery]);

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          icon={<Grid size={18} />}
          title={t("departments.title")}
          subtitle={t("departments.subtitle")}
          action={
            <Button
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => {
                actions.setShowDeptCreate(true);
                actions.setShowChairCreate(false);
              }}
            >
              {t("fm.departments.toggleOpenDept")}
            </Button>
          }
          aside={<InfoBanner text={t("fm.departments.info")} />}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section>
            <SectionHeader num="01" title={t("departments.sectionDepts")} />
            <ListSearchInput
              value={deptQuery}
              onChange={setDeptQuery}
              placeholder={t("fm.departments.searchDepts")}
              className="mb-3"
            />
            <FMDepartmentsTable
              departments={filteredDepartments}
              selectedDepartmentId={actions.selectedDept}
              isLoading={loadingDepartments}
              loadingLabel={tc("common.loading")}
              emptyLabel={deptQuery.trim() ? t("fm.departments.noMatches") : t("departments.emptyDepts")}
              nameColumnLabel={t("fm.departments.columns.name")}
              shortNameColumnLabel={t("fm.departments.columns.short")}
              actionsColumnLabel={t("fm.departments.columns.actions")}
              editLabel={t("fm.departments.editLabel")}
              deleteLabel={t("fm.departments.confirm.deleteLabel")}
              quotaLabel={t("fm.departments.quota.action")}
              subjectsLabel={t("fm.departments.subjectAssignment.action")}
              onSelectDepartment={actions.handleSelectDepartment}
              onEditDepartment={actions.openEditDept}
              onDeleteDepartment={(department) => actions.setDeleteTarget({ type: "dept", item: department })}
              onQuotaDepartment={setQuotaTarget}
              onSubjectsDepartment={actions.setSubjectsDeptTarget}
            />
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <SectionHeader
                num="02"
                title={
                  selectedDeptObj
                    ? `${t("departments.sectionChairs")} · ${selectedDeptObj.shortName ?? selectedDeptObj.name}`
                    : t("departments.sectionChairs")
                }
              />
              {actions.selectedDept && (
                <Button
                  variant="outline-secondary"
                  size="xs"
                  icon={<Plus size={12} />}
                  onClick={() => {
                    actions.setShowChairCreate(true);
                    actions.setChairForm(EMPTY_NAME_FORM);
                  }}
                >
                  {t("fm.departments.toggleOpenChair")}
                </Button>
              )}
            </div>

            {actions.selectedDept && (
              <ListSearchInput
                value={chairQuery}
                onChange={setChairQuery}
                placeholder={t("fm.departments.searchChairs")}
                className="mb-3"
              />
            )}
            <FMChairsTable
              chairs={filteredChairs}
              selectedDepartmentId={actions.selectedDept}
              selectedChairId={actions.selectedChair}
              noDepartmentSelectedLabel={t("departments.emptyChairs")}
              emptyLabel={chairQuery.trim() ? t("fm.departments.noMatches") : t("departments.emptyChairsNone")}
              nameColumnLabel={t("fm.departments.columns.name")}
              shortNameColumnLabel={t("fm.departments.columns.short")}
              actionsColumnLabel={t("fm.departments.columns.actions")}
              viewLabel={t("fm.departments.chairAssistants.viewAll")}
              editLabel={t("fm.departments.editLabel")}
              deleteLabel={t("fm.departments.confirm.deleteLabel")}
              onSelectChair={actions.handleSelectChair}
              onEditChair={actions.openEditChair}
              onDeleteChair={(chair) => actions.setDeleteTarget({ type: "chair", item: chair })}
            />
          </section>
        </div>
      </div>

      <SidePanel
        isOpen={actions.showDeptCreate}
        onClose={() => { actions.setShowDeptCreate(false); actions.setDeptForm(EMPTY_NAME_FORM); }}
        title={t("departments.newDept")}
        subtitle={t("departments.newDeptSubtitle")}
        icon={<Plus size={18} className="text-primary-300" />}
        closeLabel={t("departments.cancelLabel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button
              variant="primary" fullWidth icon={<Check size={14} />}
              onClick={() => actions.createDeptMutation.mutate()}
              loading={actions.createDeptMutation.isPending}
              disabled={!actions.deptForm.name.trim()}
            >
              {t("departments.saveLabel")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { actions.setShowDeptCreate(false); actions.setDeptForm(EMPTY_NAME_FORM); }}>
              {t("departments.cancelLabel")}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <Field label={t("departments.nameLabel")}>
            <input className={iS} value={actions.deptForm.name} onChange={(e) => actions.setDeptForm({ ...actions.deptForm, name: e.target.value })} placeholder={t("departments.nameLabel")} />
          </Field>
          <Field label={t("departments.shortNameLabel")}>
            <input className={iS} value={actions.deptForm.shortName} onChange={(e) => actions.setDeptForm({ ...actions.deptForm, shortName: e.target.value })} placeholder={t("departments.shortNameLabel")} />
          </Field>
        </div>
      </SidePanel>

      <SidePanel
        isOpen={actions.editDeptTarget != null}
        onClose={() => { actions.setEditDeptTarget(null); actions.setDeptForm(EMPTY_NAME_FORM); }}
        title={t("departments.formEditDept", { name: actions.editDeptTarget?.name ?? "" })}
        subtitle={t("fm.departments.editDeptSubtitle")}
        icon={<Edit size={18} className="text-primary-300" />}
        closeLabel={t("departments.cancelLabel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button
              variant="primary" fullWidth icon={<Check size={14} />}
              onClick={() => actions.updateDeptMutation.mutate()}
              loading={actions.updateDeptMutation.isPending}
              disabled={!actions.deptForm.name.trim()}
            >
              {t("departments.saveLabel")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { actions.setEditDeptTarget(null); actions.setDeptForm(EMPTY_NAME_FORM); }}>
              {t("departments.cancelLabel")}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <Field label={t("departments.nameLabel")}>
            <input className={iS} value={actions.deptForm.name} onChange={(e) => actions.setDeptForm({ ...actions.deptForm, name: e.target.value })} placeholder={t("departments.nameLabel")} />
          </Field>
          <Field label={t("departments.shortNameLabel")}>
            <input className={iS} value={actions.deptForm.shortName} onChange={(e) => actions.setDeptForm({ ...actions.deptForm, shortName: e.target.value })} placeholder={t("departments.shortNameLabel")} />
          </Field>
        </div>
      </SidePanel>

      <SidePanel
        isOpen={actions.showChairCreate}
        onClose={() => { actions.setShowChairCreate(false); actions.setChairForm(EMPTY_NAME_FORM); }}
        title={t("departments.newChair")}
        subtitle={t("departments.newChairSubtitle")}
        icon={<Plus size={18} className="text-primary-300" />}
        closeLabel={t("departments.cancelLabel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button
              variant="primary" fullWidth icon={<Check size={14} />}
              onClick={() => actions.createChairMutation.mutate()}
              loading={actions.createChairMutation.isPending}
              disabled={!actions.chairForm.name.trim()}
            >
              {t("departments.saveLabel")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { actions.setShowChairCreate(false); actions.setChairForm(EMPTY_NAME_FORM); }}>
              {t("departments.cancelLabel")}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <Field label={t("departments.nameLabel")}>
            <input className={iS} value={actions.chairForm.name} onChange={(e) => actions.setChairForm({ ...actions.chairForm, name: e.target.value })} placeholder={t("departments.nameLabel")} />
          </Field>
          <Field label={t("departments.shortNameLabel")}>
            <input className={iS} value={actions.chairForm.shortName} onChange={(e) => actions.setChairForm({ ...actions.chairForm, shortName: e.target.value })} placeholder={t("departments.shortNameLabel")} />
          </Field>
        </div>
      </SidePanel>

      <SidePanel
        isOpen={actions.editChairTarget != null}
        onClose={() => { actions.setEditChairTarget(null); actions.setChairForm(EMPTY_NAME_FORM); }}
        title={t("departments.formEditChair", { name: actions.editChairTarget?.name ?? "" })}
        subtitle={t("fm.departments.editChairSubtitle")}
        icon={<Edit size={18} className="text-primary-300" />}
        closeLabel={t("departments.cancelLabel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button
              variant="primary" fullWidth icon={<Check size={14} />}
              onClick={() => actions.updateChairMutation.mutate()}
              loading={actions.updateChairMutation.isPending}
              disabled={!actions.chairForm.name.trim()}
            >
              {t("departments.saveLabel")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { actions.setEditChairTarget(null); actions.setChairForm(EMPTY_NAME_FORM); }}>
              {t("departments.cancelLabel")}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <Field label={t("departments.nameLabel")}>
            <input className={iS} value={actions.chairForm.name} onChange={(e) => actions.setChairForm({ ...actions.chairForm, name: e.target.value })} placeholder={t("departments.nameLabel")} />
          </Field>
          <Field label={t("departments.shortNameLabel")}>
            <input className={iS} value={actions.chairForm.shortName} onChange={(e) => actions.setChairForm({ ...actions.chairForm, shortName: e.target.value })} placeholder={t("departments.shortNameLabel")} />
          </Field>
        </div>
      </SidePanel>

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
        onSaved={() => { setQuotaTarget(null); showToast(t("fm.departments.quota.toastSaved"), true); }}
      />

      <SidePanel
        isOpen={actions.subjectsDeptTarget != null}
        onClose={() => {
          actions.setSubjectsDeptTarget(null);
          actions.setSubjectSearchInput("");
          actions.setSubjectSearchOpen(false);
        }}
        title={t("fm.departments.subjectAssignment.title")}
        subtitle={t("fm.departments.subjectAssignment.subtitle", {
          name: actions.subjectsDeptTarget?.shortName ?? actions.subjectsDeptTarget?.name ?? "",
        })}
        icon={<Book size={18} className="text-primary-300" />}
        closeLabel={tc("common.close")}
      >
        {actions.subjectsDeptTarget && (
          <FMSubjectDepartmentPanel
            selectedDepartmentId={actions.subjectsDeptTarget.id}
            searchPlaceholder={t("fm.departments.subjectAssignment.searchPlaceholder")}
            emptyLabel={t("fm.departments.subjectAssignment.empty")}
            unassignLabel={t("fm.departments.subjectAssignment.unassign")}
            subjects={allSubjects}
            searchInput={actions.subjectSearchInput}
            searchOpen={actions.subjectSearchOpen}
            assigning={actions.assignSubjectMutation.isPending}
            onSearchInputChange={actions.setSubjectSearchInput}
            onSearchOpenChange={actions.setSubjectSearchOpen}
            onClearSearch={() => {
              actions.setSubjectSearchInput("");
              actions.setSubjectSearchOpen(false);
            }}
            onAssignSubject={(subjectId) =>
              actions.assignSubjectMutation.mutate({ subjectId, departmentId: actions.subjectsDeptTarget!.id })
            }
            onUnassignSubject={(subjectId) =>
              actions.assignSubjectMutation.mutate({ subjectId, departmentId: null })
            }
          />
        )}
      </SidePanel>

      <SidePanel
        isOpen={actions.selectedChair != null && actions.selectedDept != null}
        onClose={() => actions.setSelectedChair(null)}
        title={t("fm.departments.chairAssistants.title")}
        subtitle={selectedChairObj?.shortName ?? selectedChairObj?.name ?? ""}
        icon={<Users size={18} className="text-primary-300" />}
        closeLabel={tc("common.close")}
      >
        {actions.selectedChair && actions.selectedDept && (
          <FMChairAssistantsPanel
            selectedChairId={actions.selectedChair}
            searchPlaceholder={t("fm.departments.chairAssistants.searchPlaceholder")}
            emptyLabel={t("fm.departments.chairAssistants.empty")}
            unassignLabel={t("fm.departments.chairAssistants.unassign")}
            assistants={allAssistants}
            searchInput={actions.searchInput}
            searchOpen={actions.searchOpen}
            unassigning={actions.unassignMutation.isPending}
            onSearchInputChange={actions.setSearchInput}
            onSearchOpenChange={actions.setSearchOpen}
            onClearSearch={() => {
              actions.setSearchInput("");
              actions.setSearchOpen(false);
            }}
            onAssignAssistant={(assistantId) =>
              actions.assignMutation.mutate({
                chairId: actions.selectedChair!,
                assistantId,
                departmentId: actions.selectedDept!,
              })
            }
            onUnassignAssistant={(assistantId) =>
              actions.unassignMutation.mutate({
                chairId: actions.selectedChair!,
                assistantId,
              })
            }
          />
        )}
      </SidePanel>
    </>
  );
}


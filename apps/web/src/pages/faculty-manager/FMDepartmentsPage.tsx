import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard";
import { Button } from "../../shared/components/ui/forms/Button";
import { Grid, Plus } from "../../shared/components/icons";
import { InfoBanner, NameForm } from "../../features/admin";
import {
  FMChairAssistantsPanel,
  FMChairsTable,
  FMDepartmentsTable,
  facultyManagerService,
  type FMChair,
  type FMDepartment,
  type FMDepartmentAssistantRow,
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

  const actions = useFMDepartmentsPageActions({ queryClient });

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

  const selectedDeptObj = departments.find((department) => department.id === actions.selectedDept);
  const selectedChairObj = chairs.find((chair) => chair.id === actions.selectedChair);

  return (
    <Layout wide>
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
                actions.setShowDeptCreate((current) => !current);
                actions.setShowChairCreate(false);
              }}
            >
              {actions.showDeptCreate ? t("fm.departments.toggleCloseDept") : t("fm.departments.toggleOpenDept")}
            </Button>
          }
        />

        <InfoBanner text={t("fm.departments.info")} />

        {actions.showDeptCreate && (
          <div className="space-y-3">
            <SectionHeader num="+" title={t("departments.newDept").toUpperCase()} />
            <NameForm
              title={t("departments.newDept")}
              form={actions.deptForm}
              onChange={actions.setDeptForm}
              onSave={() => actions.createDeptMutation.mutate()}
              onCancel={() => {
                actions.setShowDeptCreate(false);
                actions.setDeptForm(EMPTY_NAME_FORM);
              }}
              isPending={actions.createDeptMutation.isPending}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section>
            <SectionHeader num="01" title={t("departments.sectionDepts")} />
            <FMDepartmentsTable
              departments={departments}
              selectedDepartmentId={actions.selectedDept}
              isLoading={loadingDepartments}
              loadingLabel={tc("common.loading")}
              emptyLabel={t("departments.emptyDepts")}
              nameColumnLabel={t("fm.departments.columns.name")}
              shortNameColumnLabel={t("fm.departments.columns.short")}
              actionsColumnLabel={t("fm.departments.columns.actions")}
              deleteLabel={t("fm.departments.confirm.deleteLabel")}
              onSelectDepartment={actions.handleSelectDepartment}
              onDeleteDepartment={(department) => actions.setDeleteTarget({ type: "dept", item: department })}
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
                    actions.setShowChairCreate((current) => !current);
                    actions.setChairForm(EMPTY_NAME_FORM);
                  }}
                >
                  {actions.showChairCreate ? t("fm.departments.toggleCloseChair") : t("fm.departments.toggleOpenChair")}
                </Button>
              )}
            </div>

            {actions.showChairCreate && actions.selectedDept && (
              <NameForm
                title={t("departments.newChair")}
                form={actions.chairForm}
                onChange={actions.setChairForm}
                onSave={() => actions.createChairMutation.mutate()}
                onCancel={() => {
                  actions.setShowChairCreate(false);
                  actions.setChairForm(EMPTY_NAME_FORM);
                }}
                isPending={actions.createChairMutation.isPending}
                borderColor="border-signal-400/40"
              />
            )}

            <FMChairsTable
              chairs={chairs}
              selectedDepartmentId={actions.selectedDept}
              selectedChairId={actions.selectedChair}
              noDepartmentSelectedLabel={t("departments.emptyChairs")}
              emptyLabel={t("departments.emptyChairsNone")}
              nameColumnLabel={t("fm.departments.columns.name")}
              shortNameColumnLabel={t("fm.departments.columns.short")}
              actionsColumnLabel={t("fm.departments.columns.actions")}
              viewLabel={t("fm.departments.chairAssistants.viewAll")}
              deleteLabel={t("fm.departments.confirm.deleteLabel")}
              onSelectChair={actions.handleSelectChair}
              onDeleteChair={(chair) => actions.setDeleteTarget({ type: "chair", item: chair })}
            />
          </section>
        </div>

        {actions.selectedChair && actions.selectedDept && (
          <FMChairAssistantsPanel
            selectedChairId={actions.selectedChair}
            selectedChairName={selectedChairObj?.shortName ?? selectedChairObj?.name ?? ""}
            title={t("fm.departments.chairAssistants.title").toUpperCase()}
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
      </div>

      <FMDepartmentsDeleteDialog
        deleteTarget={actions.deleteTarget}
        loading={actions.deleteDeptMutation.isPending || actions.deleteChairMutation.isPending}
        onConfirm={actions.handleDelete}
        onCancel={() => actions.setDeleteTarget(null)}
      />
    </Layout>
  );
}

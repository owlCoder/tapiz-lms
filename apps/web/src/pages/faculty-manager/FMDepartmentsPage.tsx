import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard";
import { Button } from "../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Grid, Plus, Trash } from "../../shared/components/icons";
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

const EMPTY_FORM = { name: "", shortName: "" };

type DeleteTarget =
  | { type: "dept"; item: FMDepartment }
  | { type: "chair"; item: FMChair }
  | null;

export default function FMDepartmentsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const queryClient = useQueryClient();

  const [selectedDept, setSelectedDept] = useState<number | null>(null);
  const [selectedChair, setSelectedChair] = useState<number | null>(null);
  const [showDeptCreate, setShowDeptCreate] = useState(false);
  const [showChairCreate, setShowChairCreate] = useState(false);
  const [deptForm, setDeptForm] = useState(EMPTY_FORM);
  const [chairForm, setChairForm] = useState(EMPTY_FORM);
  const [searchInput, setSearchInput] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);

  const { data: departments = [], isLoading: loadingDepartments } = useQuery<FMDepartment[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((response) => response.data),
  });

  const { data: chairs = [] } = useQuery<FMChair[]>({
    queryKey: ["fm", "chairs", selectedDept],
    queryFn: () => facultyManagerService.getChairs(selectedDept!).then((response) => response.data),
    enabled: selectedDept != null,
  });

  const { data: allAssistants = [] } = useQuery<FMDepartmentAssistantRow[]>({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((response) => response.data),
  });

  const selectedDeptObj = departments.find((department) => department.id === selectedDept);
  const selectedChairObj = chairs.find((chair) => chair.id === selectedChair);

  const createDeptMutation = useMutation({
    mutationFn: () =>
      facultyManagerService.createDepartment({
        name: deptForm.name,
        shortName: deptForm.shortName || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "departments"] });
      setShowDeptCreate(false);
      setDeptForm(EMPTY_FORM);
    },
  });

  const createChairMutation = useMutation({
    mutationFn: () =>
      facultyManagerService.createChair({
        departmentId: selectedDept!,
        name: chairForm.name,
        shortName: chairForm.shortName || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] });
      setShowChairCreate(false);
      setChairForm(EMPTY_FORM);
    },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: (departmentId: number) => facultyManagerService.deleteDepartment(departmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "departments"] });
      if (selectedDept === deleteTarget?.item.id) {
        setSelectedDept(null);
        setSelectedChair(null);
      }
      setDeleteTarget(null);
    },
  });

  const deleteChairMutation = useMutation({
    mutationFn: (chairId: number) => facultyManagerService.deleteChair(chairId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] });
      if (selectedChair === deleteTarget?.item.id) {
        setSelectedChair(null);
      }
      setDeleteTarget(null);
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({ chairId, assistantId, departmentId }: { chairId: number; assistantId: number; departmentId: number }) =>
      facultyManagerService.assignAssistantToChair(chairId, assistantId, departmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "assistants"] });
      setSearchInput("");
      setSearchOpen(false);
    },
  });

  const unassignMutation = useMutation({
    mutationFn: ({ chairId, assistantId }: { chairId: number; assistantId: number }) =>
      facultyManagerService.unassignAssistantFromChair(chairId, assistantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "assistants"] });
    },
  });

  const handleSelectDepartment = (departmentId: number) => {
    setSelectedDept((current) => (current === departmentId ? null : departmentId));
    setSelectedChair(null);
    setSearchInput("");
    setSearchOpen(false);
  };

  const handleSelectChair = (chairId: number) => {
    setSelectedChair((current) => (current === chairId ? null : chairId));
    setSearchInput("");
    setSearchOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "dept") {
      deleteDeptMutation.mutate(deleteTarget.item.id);
      return;
    }
    deleteChairMutation.mutate(deleteTarget.item.id);
  };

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
                setShowDeptCreate((current) => !current);
                setShowChairCreate(false);
              }}
            >
              {showDeptCreate ? t("fm.departments.toggleCloseDept") : t("fm.departments.toggleOpenDept")}
            </Button>
          }
        />

        <InfoBanner text={t("fm.departments.info")} />

        {showDeptCreate && (
          <div className="space-y-3">
            <SectionHeader num="+" title={t("departments.newDept").toUpperCase()} />
            <NameForm
              title={t("departments.newDept")}
              form={deptForm}
              onChange={setDeptForm}
              onSave={() => createDeptMutation.mutate()}
              onCancel={() => {
                setShowDeptCreate(false);
                setDeptForm(EMPTY_FORM);
              }}
              isPending={createDeptMutation.isPending}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section>
            <SectionHeader num="01" title={t("departments.sectionDepts")} />
            <FMDepartmentsTable
              departments={departments}
              selectedDepartmentId={selectedDept}
              isLoading={loadingDepartments}
              loadingLabel={tc("common.loading")}
              emptyLabel={t("departments.emptyDepts")}
              nameColumnLabel={t("fm.departments.columns.name")}
              shortNameColumnLabel={t("fm.departments.columns.short")}
              actionsColumnLabel={t("fm.departments.columns.actions")}
              deleteLabel={t("fm.departments.confirm.deleteLabel")}
              onSelectDepartment={handleSelectDepartment}
              onDeleteDepartment={(department) => setDeleteTarget({ type: "dept", item: department })}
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
              {selectedDept && (
                <Button
                  variant="outline-secondary"
                  size="xs"
                  icon={<Plus size={12} />}
                  onClick={() => {
                    setShowChairCreate((current) => !current);
                    setChairForm(EMPTY_FORM);
                  }}
                >
                  {showChairCreate ? t("fm.departments.toggleCloseChair") : t("fm.departments.toggleOpenChair")}
                </Button>
              )}
            </div>

            {showChairCreate && selectedDept && (
              <NameForm
                title={t("departments.newChair")}
                form={chairForm}
                onChange={setChairForm}
                onSave={() => createChairMutation.mutate()}
                onCancel={() => {
                  setShowChairCreate(false);
                  setChairForm(EMPTY_FORM);
                }}
                isPending={createChairMutation.isPending}
                borderColor="border-signal-400/40"
              />
            )}

            <FMChairsTable
              chairs={chairs}
              selectedDepartmentId={selectedDept}
              selectedChairId={selectedChair}
              noDepartmentSelectedLabel={t("departments.emptyChairs")}
              emptyLabel={t("departments.emptyChairsNone")}
              nameColumnLabel={t("fm.departments.columns.name")}
              shortNameColumnLabel={t("fm.departments.columns.short")}
              actionsColumnLabel={t("fm.departments.columns.actions")}
              viewLabel={t("fm.departments.chairAssistants.viewAll")}
              deleteLabel={t("fm.departments.confirm.deleteLabel")}
              onSelectChair={handleSelectChair}
              onDeleteChair={(chair) => setDeleteTarget({ type: "chair", item: chair })}
            />
          </section>
        </div>

        {selectedChair && selectedDept && (
          <FMChairAssistantsPanel
            selectedChairId={selectedChair}
            selectedChairName={selectedChairObj?.shortName ?? selectedChairObj?.name ?? ""}
            title={t("fm.departments.chairAssistants.title").toUpperCase()}
            searchPlaceholder={t("fm.departments.chairAssistants.searchPlaceholder")}
            emptyLabel={t("fm.departments.chairAssistants.empty")}
            unassignLabel={t("fm.departments.chairAssistants.unassign")}
            assistants={allAssistants}
            searchInput={searchInput}
            searchOpen={searchOpen}
            unassigning={unassignMutation.isPending}
            onSearchInputChange={setSearchInput}
            onSearchOpenChange={setSearchOpen}
            onClearSearch={() => {
              setSearchInput("");
              setSearchOpen(false);
            }}
            onAssignAssistant={(assistantId) =>
              assignMutation.mutate({
                chairId: selectedChair,
                assistantId,
                departmentId: selectedDept,
              })
            }
            onUnassignAssistant={(assistantId) =>
              unassignMutation.mutate({
                chairId: selectedChair,
                assistantId,
              })
            }
          />
        )}
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title={t("universities.confirm.deleteTitle", { name: deleteTarget.item.name })}
          description={
            deleteTarget.type === "dept"
              ? t("fm.departments.confirm.deleteDesc_dept")
              : t("fm.departments.confirm.deleteDesc_chair")
          }
          confirmLabel={t("fm.departments.confirm.deleteLabel")}
          danger
          icon={<Trash size={16} />}
          loading={deleteDeptMutation.isPending || deleteChairMutation.isPending}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </Layout>
  );
}

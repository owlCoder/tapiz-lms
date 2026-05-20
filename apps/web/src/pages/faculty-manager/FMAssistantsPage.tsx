import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Users, Plus, UserCheck, UserMinus } from "../../shared/components/icons";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { SearchInput } from "../../shared/components/shared/SearchInput";
import { FMAssistantCreateForm } from "../../features/facultyManager/components/assistants/FMAssistantCreateForm";
import { FMAssistantTableRow, type FMAssistantRow } from "../../features/facultyManager/components/assistants/FMAssistantTableRow";
import { FMAssistantSkeletonRows } from "../../features/facultyManager/components/assistants/FMAssistantSkeletonRows";
import {
  EMPTY_FM_ASSISTANT_CREATE,
  EMPTY_FM_ASSISTANT_EDIT,
  type FMAssistantEditForm,
  type FMChairOption,
  type FMDeptOption,
} from "../../features/facultyManager/components/assistants/fmAssistantFormTypes";

export default function FMAssistantsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_FM_ASSISTANT_CREATE);
  const [editTarget, setEditTarget] = useState<FMAssistantRow | null>(null);
  const [editForm, setEditForm] = useState<FMAssistantEditForm>(EMPTY_FM_ASSISTANT_EDIT);
  const [confirmToggle, setConfirmToggle] = useState<FMAssistantRow | null>(null);
  const [search, setSearch] = useState("");

  const { data: assistants = [], isLoading } = useQuery<FMAssistantRow[]>({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });

  const { data: departments = [] } = useQuery<FMDeptOption[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((r) => r.data),
  });

  const createDeptId = createForm.departmentId ? Number(createForm.departmentId) : null;
  const { data: createChairs = [], isLoading: createChairsLoading } = useQuery<FMChairOption[]>({
    queryKey: ["fm", "chairs", createDeptId],
    queryFn: () => facultyManagerService.getChairs(createDeptId!).then((r) => r.data),
    enabled: !!createDeptId,
  });

  const editDeptId = editForm.departmentId ? Number(editForm.departmentId) : null;
  const { data: editChairs = [], isLoading: editChairsLoading } = useQuery<FMChairOption[]>({
    queryKey: ["fm", "chairs", editDeptId],
    queryFn: () => facultyManagerService.getChairs(editDeptId!).then((r) => r.data),
    enabled: !!editDeptId,
  });

  const createMutation = useMutation({
    mutationFn: () => facultyManagerService.createAssistant({
      firstName: createForm.firstName,
      lastName: createForm.lastName,
      email: createForm.email,
      password: createForm.password,
      departmentId: createForm.departmentId ? Number(createForm.departmentId) : null,
      chairId: createForm.chairId ? Number(createForm.chairId) : null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "assistants"] });
      setShowCreate(false);
      setCreateForm(EMPTY_FM_ASSISTANT_CREATE);
    },
  });

  const editMutation = useMutation({
    mutationFn: (id: number) => facultyManagerService.updateAssistant(id, {
      firstName: editForm.firstName,
      lastName: editForm.lastName,
      email: editForm.email,
      departmentId: editForm.departmentId ? Number(editForm.departmentId) : null,
      chairId: editForm.chairId ? Number(editForm.chairId) : null,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "assistants"] }); setEditTarget(null); },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => facultyManagerService.activateAssistant(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "assistants"] }); setConfirmToggle(null); },
  });

  const openEdit = (a: FMAssistantRow) => {
    setEditForm({
      firstName: a.firstName,
      lastName: a.lastName,
      email: a.email,
      departmentId: a.departmentId != null ? String(a.departmentId) : "",
      chairId: a.chairId != null ? String(a.chairId) : "",
    });
    setEditTarget(a);
  };

  const filtered = search.trim()
    ? assistants.filter((a) => `${a.firstName} ${a.lastName} ${a.email}`.toLowerCase().includes(search.trim().toLowerCase()))
    : assistants;

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Users size={18} />}
          title={t("fm.assistants.title")}
          subtitle={t("fm.assistants.subtitle", { count: assistants.length })}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); setEditTarget(null); }}>
              {showCreate ? t("fm.assistants.toggleClose") : t("fm.assistants.toggleOpen")}
            </Button>
          }
        />

        <InfoBanner text={t("fm.assistants.info")} />

        {showCreate && (
          <FMAssistantCreateForm
            form={createForm} onChange={setCreateForm}
            onSave={() => createMutation.mutate()}
            onCancel={() => { setShowCreate(false); setCreateForm(EMPTY_FM_ASSISTANT_CREATE); }}
            isPending={createMutation.isPending}
            isError={createMutation.isError}
            departments={departments}
            chairs={createChairs}
            chairsLoading={createChairsLoading}
          />
        )}

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Pretraga po imenu ili email-u..."
          style={{ width: 340 }}
          inputClassName="w-full pr-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
          iconClassName="text-txt-4"
          clearable={false}
        />

        <section>
          <SectionHeader num="01" title="LISTA ASISTENATA" />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {["IME I PREZIME", "EMAIL", "STATUS", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <FMAssistantSkeletonRows /> : filtered.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema asistenata</td></tr>
                ) : filtered.map((a) => (
                  <FMAssistantTableRow
                    key={a.id} a={a}
                    isEditOpen={editTarget?.id === a.id}
                    editForm={editForm} onEditFormChange={setEditForm}
                    onEdit={openEdit}
                    onToggleActive={setConfirmToggle}
                    onSaveEdit={() => editMutation.mutate(a.id)}
                    onCancelEdit={() => setEditTarget(null)}
                    editPending={editMutation.isPending}
                    departments={departments}
                    editChairs={editChairs}
                    editChairsLoading={editChairsLoading}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive !== false ? t("fm.assistants.confirm.deactivateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName }) : t("fm.assistants.confirm.activateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName })}
          description={confirmToggle.isActive !== false ? t("fm.assistants.confirm.deactivateDesc") : t("fm.assistants.confirm.activateDesc")}
          confirmLabel={confirmToggle.isActive !== false ? t("fm.assistants.confirm.deactivateLabel") : t("fm.assistants.confirm.activateLabel")}
          danger={confirmToggle.isActive !== false}
          icon={confirmToggle.isActive !== false ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activateMutation.isPending}
          onConfirm={() => activateMutation.mutate({ id: confirmToggle.id, isActive: !(confirmToggle.isActive !== false) })}
          onCancel={() => setConfirmToggle(null)}
        />
      )}
    </Layout>
  );
}

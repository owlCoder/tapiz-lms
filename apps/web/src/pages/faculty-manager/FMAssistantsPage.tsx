import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../../shared/hooks/useToast";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SectionHeader } from "../../features/dashboard";
import { Button, Select } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Surface } from "@tapizlabs/ui";
import { Users, Plus, Check, X, UserCheck, UserMinus, FormError } from "@tapizlabs/ui";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";
import { facultyManagerService } from "../../features/facultyManager";
import { AdminSearchInput, Field, adminInputClass as iS } from "../../features/admin";
import { InfoBanner } from "../../features/admin";
import { FMAssistantTableRow, type FMAssistantRow } from "../../features/facultyManager";
import { FMAssistantSubjectsModal } from "../../features/facultyManager";
import {
  EMPTY_FM_ASSISTANT_CREATE,
  EMPTY_FM_ASSISTANT_EDIT,
  type FMAssistantEditForm,
  type FMChairOption,
  type FMDeptOption,
} from "../../features/facultyManager";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";

type PanelMode = { type: "create" } | { type: "edit"; item: FMAssistantRow } | null;

export default function FMAssistantsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [panel, setPanel] = useState<PanelMode>(null);
  const [createForm, setCreateForm] = useState(EMPTY_FM_ASSISTANT_CREATE);
  const [editForm, setEditForm] = useState<FMAssistantEditForm>(EMPTY_FM_ASSISTANT_EDIT);
  const [confirmToggle, setConfirmToggle] = useState<FMAssistantRow | null>(null);
  const [subjectsAssistant, setSubjectsAssistant] = useState<FMAssistantRow | null>(null);

  const closePanel = () => setPanel(null);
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
      closePanel();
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
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "assistants"] }); closePanel(); },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => facultyManagerService.activateAssistant(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "assistants"] }); setConfirmToggle(null); },
    onError: () => showToast(t("fm.assistants.toasts.toggleError"), false),
  });

  const openCreate = () => { setCreateForm(EMPTY_FM_ASSISTANT_CREATE); setPanel({ type: "create" }); };
  const openEdit = (a: FMAssistantRow) => {
    setEditForm({
      firstName: a.firstName,
      lastName: a.lastName,
      email: a.email,
      departmentId: a.departmentId != null ? String(a.departmentId) : "",
      chairId: a.chairId != null ? String(a.chairId) : "",
    });
    setPanel({ type: "edit", item: a });
  };

  const savePanel = () => {
    if (panel?.type === "create") createMutation.mutate();
    else if (panel?.type === "edit") editMutation.mutate(panel.item.id);
  };
  const savePending = createMutation.isPending || editMutation.isPending;
  const panelTitle = panel?.type === "create" ? t("fm.assistantForm.sectionTitle")
    : panel?.type === "edit" ? `${panel.item.firstName} ${panel.item.lastName}`
      : "";

  const filtered = search.trim()
    ? assistants.filter((a) => `${a.firstName} ${a.lastName} ${a.email}`.toLowerCase().includes(search.trim().toLowerCase()))
    : assistants;

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          icon={<Users size={18} />}
          title={t("fm.assistants.title")}
          subtitle={t("fm.assistants.subtitle", { count: assistants.length })}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={openCreate}>
              {t("fm.assistants.toggleOpen")}
            </Button>
          }
          aside={<InfoBanner text={t("fm.assistants.info")} />}
        />

        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("assistants.searchPlaceholder")}
        />

        <section>
          <SectionHeader title={t("fm.assistants.section")} />
          <Surface radius="xl" padding="none" className="mt-4 max-w-full overflow-hidden border-border/60">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border/60 bg-ink-300">
                  {[t("fm.assistants.columns.name"), t("fm.assistants.columns.email"), t("fm.assistants.columns.status"), t("fm.assistants.columns.actions")].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={4}><PageLoadingState size="compact" /></td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={4}><TableEmptyState glyph="people" message={t("assistants.empty")} description={t("assistants.emptyDesc")} /></td></tr>
                ) : filtered.map((a) => (
                  <FMAssistantTableRow
                    key={a.id} a={a}
                    onEdit={openEdit}
                    onToggleActive={setConfirmToggle}
                    onViewSubjects={setSubjectsAssistant}
                  />
                ))}
              </tbody>
            </table>
          </Surface>
        </section>
      </div>

      <SidePanel
        isOpen={panel !== null}
        onClose={closePanel}
        title={panelTitle}
        subtitle={t("fm.assistantForm.subtitle")}
        icon={<Users size={18} className="text-primary-300" />}
        closeLabel={t("fm.assistantForm.cancel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button variant="primary" fullWidth icon={<Check size={14} />} onClick={savePanel} loading={savePending}>
              {panel?.type === "edit" ? t("departments.saveLabel") : t("fm.assistantForm.create")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={closePanel}>
              {t("fm.assistantForm.cancel")}
            </Button>
          </div>
        }
      >
        {panel?.type === "create" ? (
          <div className="grid grid-cols-1 gap-4">
            <Field label={t("fm.assistantForm.firstName")}>
              <input className={iS} value={createForm.firstName} onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })} />
            </Field>
            <Field label={t("fm.assistantForm.lastName")}>
              <input className={iS} value={createForm.lastName} onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })} />
            </Field>
            <Field label={t("fm.assistantForm.email")}>
              <input type="email" className={iS} value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} placeholder="email@example.com" />
            </Field>
            <Field label={t("fm.assistantForm.password")}>
              <input type="password" className={iS} value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
            </Field>
            <Field label={t("fm.assistantForm.department")}>
              <Select
                className={iS}
                value={createForm.departmentId}
                onChange={(e) => setCreateForm({ ...createForm, departmentId: e.target.value, chairId: "" })}
              >
                <option value="">{t("fm.assistantForm.noAssigned")}</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}{d.shortName ? ` (${d.shortName})` : ""}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("fm.assistantForm.chair")}>
              <Select
                className={iS}
                value={createForm.chairId}
                onChange={(e) => setCreateForm({ ...createForm, chairId: e.target.value })}
                disabled={!createForm.departmentId || createChairsLoading}
              >
                <option value="">{t("fm.assistantForm.noAssigned")}</option>
                {createChairs.map((ch) => (
                  <option key={ch.id} value={ch.id}>{ch.name}{ch.shortName ? ` (${ch.shortName})` : ""}</option>
                ))}
              </Select>
            </Field>
            <FormError message={createMutation.isError ? t("fm.assistantForm.createError") : null} />
          </div>
        ) : panel?.type === "edit" ? (
          <div className="grid grid-cols-1 gap-4">
            <Field label={t("fm.assistantForm.firstName")}>
              <input className={iS} value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} />
            </Field>
            <Field label={t("fm.assistantForm.lastName")}>
              <input className={iS} value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} />
            </Field>
            <Field label={t("fm.assistantForm.email")}>
              <input type="email" className={iS} value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
            </Field>
            <Field label={t("fm.assistantForm.department")}>
              <Select
                className={iS}
                value={editForm.departmentId}
                onChange={(e) => setEditForm({ ...editForm, departmentId: e.target.value, chairId: "" })}
              >
                <option value="">{t("fm.assistantForm.noAssigned")}</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}{d.shortName ? ` (${d.shortName})` : ""}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("fm.assistantForm.chair")}>
              <Select
                className={iS}
                value={editForm.chairId}
                onChange={(e) => setEditForm({ ...editForm, chairId: e.target.value })}
                disabled={!editForm.departmentId || editChairsLoading}
              >
                <option value="">{t("fm.assistantForm.noAssigned")}</option>
                {editChairs.map((ch) => (
                  <option key={ch.id} value={ch.id}>{ch.name}{ch.shortName ? ` (${ch.shortName})` : ""}</option>
                ))}
              </Select>
            </Field>
          </div>
        ) : null}
      </SidePanel>

      <FMAssistantSubjectsModal assistant={subjectsAssistant} onClose={() => setSubjectsAssistant(null)} />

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
    </>
  );
}



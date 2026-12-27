import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, ConfirmDialog, Edit, Plus, UserCheck, UserMinus } from "@tapizlabs/ui";
import {
  FMAssistantFormDialog,
  FMAssistantProfile,
  facultyManagerService,
  type FMAssistantRow,
  type FMDeptOption,
} from "../../features/facultyManager";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { Directory } from "../../shared/components/ui/directory/Directory";
import { useToast } from "../../shared/hooks/useToast";

/** Undefined is closed, null creates a new account. */
type FormTarget = FMAssistantRow | null | undefined;

export default function FMAssistantsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [formTarget, setFormTarget] = useState<FormTarget>(undefined);
  const [confirmToggle, setConfirmToggle] = useState<FMAssistantRow | null>(null);

  const { data: assistants = [], isLoading } = useQuery<FMAssistantRow[]>({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });

  const { data: departments = [] } = useQuery<FMDeptOption[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((r) => r.data),
  });
  const departmentName = (id: number | null | undefined) => {
    const department = departments.find((d) => d.id === id);
    return department ? (department.shortName ?? department.name) : "";
  };

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => facultyManagerService.activateAssistant(id, isActive),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "assistants"] });
      setConfirmToggle(null);
    },
    onError: () => showToast(t("fm.assistants.toasts.toggleError"), false),
  });

  const query = search.trim().toLowerCase();
  const filtered = query
    ? assistants.filter((a) => `${a.firstName} ${a.lastName} ${a.email}`.toLowerCase().includes(query))
    : assistants;
  const toggleActive = confirmToggle ? confirmToggle.isActive !== false : false;
  const names = confirmToggle ? { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName } : {};

  return (
    <div className="flex flex-col gap-3">
      <ScreenTitle title={t("fm.assistants.title")} subtitle={t("fm.assistants.subtitle", { count: assistants.length })}>
        <Button variant="primary" icon={<Plus size={14} />} onClick={() => setFormTarget(null)}>
          {t("fm.assistants.toggleOpen")}
        </Button>
      </ScreenTitle>

      <Directory
        columns={[t("directory.department")]}
        loading={isLoading}
        empty={{ title: t("assistants.empty"), description: t("assistants.emptyDesc") }}
        toolbar={<ListSearchInput className="min-w-0 flex-1 sm:max-w-sm" value={search} onChange={setSearch} placeholder={t("assistants.searchPlaceholder")} />}
        people={filtered.map((a) => {
          const active = a.isActive !== false;
          return {
            id: a.id,
            firstName: a.firstName,
            lastName: a.lastName,
            email: a.email,
            active,
            cells: [departmentName(a.departmentId)],
            facts: [],
            extra: <FMAssistantProfile assistantId={a.id} department={departmentName(a.departmentId)} />,
            actions: [
              { key: "edit", primary: true, label: t("shared.actions.edit"), icon: <Edit size={14} />, onSelect: () => setFormTarget(a) },
              {
                key: "toggle",
                label: active ? t("shared.actions.deactivate") : t("shared.actions.activate"),
                icon: active ? <UserMinus size={14} /> : <UserCheck size={14} />,
                danger: active,
                onSelect: () => setConfirmToggle(a),
              },
            ],
          };
        })}
      />

      {formTarget !== undefined ? <FMAssistantFormDialog assistant={formTarget} onClose={() => setFormTarget(undefined)} /> : null}

      {confirmToggle && (
        <ConfirmDialog
          title={toggleActive ? t("fm.assistants.confirm.deactivateTitle", names) : t("fm.assistants.confirm.activateTitle", names)}
          description={toggleActive ? t("fm.assistants.confirm.deactivateDesc") : t("fm.assistants.confirm.activateDesc")}
          confirmLabel={toggleActive ? t("fm.assistants.confirm.deactivateLabel") : t("fm.assistants.confirm.activateLabel")}
          danger={toggleActive}
          icon={toggleActive ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activateMutation.isPending}
          onConfirm={() => activateMutation.mutate({ id: confirmToggle.id, isActive: !toggleActive })}
          onCancel={() => setConfirmToggle(null)}
        />
      )}
    </div>
  );
}

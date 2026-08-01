import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { StudentGroupDto } from "@tapizlabs/sdk/timetable";
import { facultyManagerService, type StudyProgram } from "../../facultyManager";
import {
  useCreateStudentGroup,
  useDeleteStudentGroup,
  useStudentGroups,
  useUpdateStudentGroup,
} from "../hooks/useTimetable";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { ActionMenu, Button, ConfirmDialog, DataTable, FormError, Plus, Select, SidePanel, type Column } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

export function StudentGroupsPanel() {
  const { t } = useTranslation("timetable");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const { data: groups = [], isLoading } = useStudentGroups();
  const { mutate: createGroup, isPending: creating } = useCreateStudentGroup();
  const { mutate: updateGroup, isPending: updating } = useUpdateStudentGroup();
  const { mutate: deleteGroup, isPending: deleting } = useDeleteStudentGroup();

  const [formTarget, setFormTarget] = useState<StudentGroupDto | "new" | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentGroupDto | null>(null);

  const groupName = (id: number | null) => (id != null ? (groups.find((g) => g.id === id)?.name ?? `#${id}`) : "-");

  const columns: Column<StudentGroupDto>[] = [
    { id: "name", header: t("groups.name"), cell: (g) => <span className="text-xs-plus font-semibold text-txt-1">{g.name}</span> },
    { id: "parent", header: t("groups.parent"), cell: (g) => <span className="text-xs text-txt-3">{groupName(g.parentGroupId)}</span> },
    { id: "studentCount", header: t("groups.studentCount"), cell: (g) => <span className="text-xs text-txt-3">{g.studentCount ?? "-"}</span> },
  ];

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    deleteGroup(deleteTarget.id, {
      onSuccess: () => { showToast(t("delete.confirm"), true); setDeleteTarget(null); },
      onError: (err) => { showToast(resolveApiError(err, t("groups.deleteError")), false); setDeleteTarget(null); },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" icon={<Plus size={13} />} onClick={() => setFormTarget("new")}>
          {t("groups.create")}
        </Button>
      </div>
      {isLoading ? (
        <PageLoadingState />
      ) : (
        <DataTable<StudentGroupDto>
        data={groups}
        columns={columns}
        rowKey={(g) => String(g.id)}
        emptyState={<TableEmptyState surface={false} size="compact" glyph="people" message={t("groups.empty")} />}
        rowActions={(g) => (
          <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <ActionMenu
              label={t("table.actions")}
              icon={<Icon.Gear size={12} />}
              buttonVariant="secondary"
              buttonSize="xs"
              menuStyle={{ minWidth: "10rem" }}
              items={[
                { key: "edit", label: t("table.edit"), icon: <Icon.Edit size={14} />, onSelect: () => setFormTarget(g) },
                { key: "delete", label: t("table.delete"), icon: <Icon.Trash size={14} />, danger: true, onSelect: () => setDeleteTarget(g) },
              ]}
            />
          </div>
        )}
        />
      )}

      <StudentGroupForm
        target={formTarget}
        groups={groups}
        creating={creating}
        updating={updating}
        onCreate={createGroup}
        onUpdate={updateGroup}
        onDone={(ok) => { setFormTarget(null); if (ok) showToast(t("form.save"), true); }}
      />

      {deleteTarget && (
        <ConfirmDialog
          title={t("groups.deleteTitle")}
          description={t("groups.deleteDescription", { name: deleteTarget.name })}
          confirmLabel={t("table.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleting}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

interface StudentGroupFormProps {
  target: StudentGroupDto | "new" | null;
  groups: StudentGroupDto[];
  creating: boolean;
  updating: boolean;
  onCreate: ReturnType<typeof useCreateStudentGroup>["mutate"];
  onUpdate: ReturnType<typeof useUpdateStudentGroup>["mutate"];
  onDone: (ok: boolean) => void;
}

function StudentGroupForm({ target, groups, creating, updating, onCreate, onUpdate, onDone }: StudentGroupFormProps) {
  const { t } = useTranslation("timetable");
  const { resolveApiError } = useApiError();
  const isOpen = target != null;
  const isEdit = target != null && target !== "new";

  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });

  const [studyProgramId, setStudyProgramId] = useState("");
  const [name, setName] = useState("");
  const [parentGroupId, setParentGroupId] = useState("");
  const [studentCount, setStudentCount] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setStudyProgramId(isEdit ? String(target.studyProgramId) : (studyPrograms[0] ? String(studyPrograms[0].id) : ""));
      setName(isEdit ? target.name : "");
      setParentGroupId(isEdit && target.parentGroupId != null ? String(target.parentGroupId) : "");
      setStudentCount(isEdit && target.studentCount != null ? String(target.studentCount) : "");
      setError(null);
    }
  }

  const handleSubmit = () => {
    setError(null);
    if (!name.trim()) { setError(t("groups.nameRequired")); return; }
    if (!isEdit && !studyProgramId) { setError(t("generate.studyProgramRequired")); return; }

    const payload = {
      name: name.trim(),
      parentGroupId: parentGroupId ? Number(parentGroupId) : null,
      studentCount: studentCount ? Number(studentCount) : null,
    };

    if (isEdit) {
      onUpdate({ groupId: target.id, data: payload }, {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("groups.saveError"))),
      });
    } else {
      onCreate({ studyProgramId: Number(studyProgramId), ...payload }, {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("groups.saveError"))),
      });
    }
  };

  const isPending = creating || updating;
  const candidateParents = groups.filter((g) => !isEdit || g.id !== target.id);

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={isEdit ? t("groups.editTitle") : t("groups.createTitle")}
      icon={<Icon.Users size={18} className="text-primary-300" />}
      closeLabel={t("form.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("form.saving") : t("form.save")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("form.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        {!isEdit && (
          <Field label={t("generate.studyProgramLabel")}>
            <Select value={studyProgramId} onChange={(e) => setStudyProgramId(e.target.value)} className={iS}>
              <option value="">{t("generate.selectStudyProgram")}</option>
              {studyPrograms.map((sp) => (
                <option key={sp.id} value={sp.id}>{sp.name}</option>
              ))}
            </Select>
          </Field>
        )}
        <Field label={t("groups.name")}>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={iS} maxLength={100} />
        </Field>
        <Field label={t("groups.parent")}>
          <Select value={parentGroupId} onChange={(e) => setParentGroupId(e.target.value)} className={iS}>
            <option value="">{t("groups.noParent")}</option>
            {candidateParents.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </Select>
        </Field>
        <Field label={t("groups.studentCount")}>
          <input type="number" min={0} max={2000} value={studentCount} onChange={(e) => setStudentCount(e.target.value)} className={iS} />
        </Field>
        <FormError message={error} />
      </form>
    </SidePanel>
  );
}

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Clipboard, Plus, Trash, UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { InfoBanner } from "../../features/admin/components/shared";
import { ManagerCreateForm, EMPTY_CREATE } from "../../features/admin/components/managers/ManagerCreateForm";
import { ManagerTableRow, type FacultyManager } from "../../features/admin/components/managers/ManagerTableRow";
import { ManagerSkeletonRows } from "../../features/admin/components/managers/ManagerSkeletonRows";
import { EMPTY_EDIT } from "../../features/admin/components/managers/ManagerEditFormCell";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

export default function AdminFacultyManagersPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<FacultyManager | null>(null);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [editForm, setEditForm] = useState(EMPTY_EDIT);
  const [deleteTarget, setDeleteTarget] = useState<FacultyManager | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<FacultyManager | null>(null);

  const { data: managers = [], isLoading } = useQuery<FacultyManager[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", createForm.universityId],
    queryFn: () => adminService.getFaculties(createForm.universityId as number).then((r) => r.data),
    enabled: !!createForm.universityId,
  });

  const createMutation = useMutation({
    mutationFn: () => adminService.createFacultyManager({ facultyId: Number(createForm.facultyId), email: createForm.email, firstName: createForm.firstName, lastName: createForm.lastName, password: createForm.password }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setShowCreate(false); setCreateForm(EMPTY_CREATE); },
  });

  const editMutation = useMutation({
    mutationFn: (id: number) => adminService.updateFacultyManager(id, { firstName: editForm.firstName, lastName: editForm.lastName, email: editForm.email }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setEditTarget(null); },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateFacultyManager(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setConfirmToggle(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFacultyManager(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setDeleteTarget(null); },
  });

  const openEdit = (m: FacultyManager) => {
    setEditForm({ firstName: m.firstName, lastName: m.lastName, email: m.email });
    setEditTarget(m);
  };

  const allFaculties = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties-all"],
    queryFn: async () => {
      const univsRes = await adminService.getUniversities();
      const univs: University[] = univsRes.data;
      const results = await Promise.all(univs.map((u) => adminService.getFaculties(u.id).then((r) => r.data as Faculty[])));
      return results.flat();
    },
  });

  const facultyLabel = (facId: number) => {
    const f = allFaculties.data?.find((x) => x.id === facId);
    return f ? f.shortName : `F${facId}`;
  };

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Clipboard size={18} />}
          title="Odgovorna lica fakulteta"
          subtitle={`Upravljanje pristupom po fakultetima · ${managers.length} odgovornih lica`}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); setEditTarget(null); }}>
              {showCreate ? "Zatvori" : "Novi menadžer"}
            </Button>
          }
        />

        <InfoBanner text="Pregled i upravljanje faculty menadžerima — kreiranje naloga, izmena podataka i kontrola pristupa." />

        {showCreate && (
          <ManagerCreateForm
            form={createForm} onChange={setCreateForm}
            universities={universities} faculties={faculties}
            onSave={() => createMutation.mutate()}
            onCancel={() => { setShowCreate(false); setCreateForm(EMPTY_CREATE); }}
            isPending={createMutation.isPending}
            isError={createMutation.isError}
          />
        )}

        <section>
          <SectionHeader num="01" title="LISTA MENADŽERA" />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr className="border-b border-border bg-ink-300">
                  {["IME", "EMAIL", "FAKULTET", "STATUS", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <ManagerSkeletonRows /> : managers.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema menadžera</td></tr>
                ) : managers.map((m) => (
                  <ManagerTableRow
                    key={m.id} m={m}
                    isEditOpen={editTarget?.id === m.id}
                    editForm={editForm} onEditFormChange={setEditForm}
                    facultyLabel={facultyLabel}
                    onEdit={openEdit}
                    onToggleActive={setConfirmToggle}
                    onDelete={setDeleteTarget}
                    onSaveEdit={() => editMutation.mutate(m.id)}
                    onCancelEdit={() => setEditTarget(null)}
                    editPending={editMutation.isPending}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive ? `Deaktivirati ${confirmToggle.firstName} ${confirmToggle.lastName}?` : `Aktivirati ${confirmToggle.firstName} ${confirmToggle.lastName}?`}
          description={confirmToggle.isActive ? "Menadžer neće moći da se prijavi na sistem." : "Menadžer će ponovo moći da se prijavi na sistem."}
          confirmLabel={confirmToggle.isActive ? "Deaktiviraj" : "Aktiviraj"}
          danger={confirmToggle.isActive ?? false}
          icon={confirmToggle.isActive ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activateMutation.isPending}
          onConfirm={() => activateMutation.mutate({ id: confirmToggle.id, isActive: !confirmToggle.isActive })}
          onCancel={() => setConfirmToggle(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Obrisati "${deleteTarget.firstName} ${deleteTarget.lastName}"?`}
          description="Nalog menadžera će biti trajno obrisan. Ova akcija je nepovratna."
          confirmLabel="Obriši" danger
          icon={<Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </Layout>
  );
}

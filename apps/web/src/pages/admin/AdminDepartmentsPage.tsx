import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface Department { id: number; name: string; shortName: string | null; }
interface Chair { id: number; name: string; shortName: string | null; }

export default function AdminDepartmentsPage() {
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [selectedFacId, setSelectedFacId] = useState<number | null>(null);
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [deptForm, setDeptForm] = useState<{ name: string; shortName: string } | null>(null);
  const [chairForm, setChairForm] = useState<{ name: string; shortName: string } | null>(null);

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", selectedUnivId],
    queryFn: () => adminService.getFaculties(selectedUnivId!).then((r) => r.data),
    enabled: selectedUnivId != null,
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["admin", "departments", selectedFacId],
    queryFn: () => adminService.getDepartmentsByFaculty(selectedFacId!).then((r) => r.data),
    enabled: selectedFacId != null,
  });

  const { data: chairs = [] } = useQuery<Chair[]>({
    queryKey: ["admin", "chairs", selectedDeptId],
    queryFn: () => adminService.getChairsByDepartment(selectedDeptId!).then((r) => r.data),
    enabled: selectedDeptId != null,
  });

  const createDeptMutation = useMutation({
    mutationFn: (data: { name: string; shortName?: string }) =>
      adminService.createDepartment({ facultyId: selectedFacId!, ...data }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); setDeptForm(null); },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteDepartment(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); setSelectedDeptId(null); },
  });

  const createChairMutation = useMutation({
    mutationFn: (data: { name: string; shortName?: string }) =>
      adminService.createChair({ departmentId: selectedDeptId!, ...data }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }); setChairForm(null); },
  });

  const deleteChairMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteChair(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }),
  });

  return (
    <Layout>
      <div className="p-6 space-y-6">
        <h1 className="text-xl font-bold text-txt-1">Departmani i katedre</h1>

        {/* Selektori */}
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-xs text-txt-4 mb-1">Univerzitet</label>
            <select
              className="rounded border border-border bg-ink-300 px-3 py-1.5 text-sm text-txt-1"
              value={selectedUnivId ?? ""}
              onChange={(e) => { setSelectedUnivId(e.target.value ? Number(e.target.value) : null); setSelectedFacId(null); setSelectedDeptId(null); }}
            >
              <option value="">— Odaberi —</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
            </select>
          </div>
          {selectedUnivId && (
            <div>
              <label className="block text-xs text-txt-4 mb-1">Fakultet</label>
              <select
                className="rounded border border-border bg-ink-300 px-3 py-1.5 text-sm text-txt-1"
                value={selectedFacId ?? ""}
                onChange={(e) => { setSelectedFacId(e.target.value ? Number(e.target.value) : null); setSelectedDeptId(null); }}
              >
                <option value="">— Odaberi —</option>
                {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
              </select>
            </div>
          )}
        </div>

        {selectedFacId && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Departmani */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-txt-2">Departmani</h2>
                <button
                  onClick={() => setDeptForm({ name: "", shortName: "" })}
                  className="rounded bg-primary-300 px-2 py-1 text-xs font-semibold text-ink-100"
                >
                  + Novi
                </button>
              </div>
              {departments.map((d) => (
                <div
                  key={d.id}
                  onClick={() => setSelectedDeptId(d.id === selectedDeptId ? null : d.id)}
                  className={`flex cursor-pointer items-center justify-between rounded border p-3 transition-colors ${
                    selectedDeptId === d.id ? "border-primary-300 bg-ink-300" : "border-border bg-ink-200 hover:bg-ink-300"
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-txt-1">{d.name}</div>
                    {d.shortName && <div className="text-xs text-txt-4">{d.shortName}</div>}
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); if (window.confirm("Obrisati departman?")) deleteDeptMutation.mutate(d.id); }}
                    className="text-xs text-warn hover:text-red-400"
                  >
                    Obriši
                  </button>
                </div>
              ))}
              {departments.length === 0 && <div className="text-xs text-txt-4">Nema departmana</div>}
            </div>

            {/* Katedre */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-txt-2">
                  {selectedDeptId ? "Katedre" : "Odaberite departman"}
                </h2>
                {selectedDeptId && (
                  <button
                    onClick={() => setChairForm({ name: "", shortName: "" })}
                    className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                  >
                    + Katedra
                  </button>
                )}
              </div>
              {selectedDeptId && chairs.map((ch) => (
                <div key={ch.id} className="flex items-center justify-between rounded border border-border bg-ink-200 p-3">
                  <div>
                    <div className="text-sm font-medium text-txt-1">{ch.name}</div>
                    {ch.shortName && <div className="text-xs text-txt-4">{ch.shortName}</div>}
                  </div>
                  <button
                    onClick={() => { if (window.confirm("Obrisati katedru?")) deleteChairMutation.mutate(ch.id); }}
                    className="text-xs text-warn hover:text-red-400"
                  >
                    Obriši
                  </button>
                </div>
              ))}
              {selectedDeptId && chairs.length === 0 && <div className="text-xs text-txt-4">Nema katedri</div>}
            </div>
          </div>
        )}
      </div>

      {deptForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-80 rounded border border-border bg-ink-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-txt-1">Novi departman</h3>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Naziv</label>
              <input className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Kratko ime (opciono)</label>
              <input className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1" value={deptForm.shortName} onChange={(e) => setDeptForm({ ...deptForm, shortName: e.target.value })} />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeptForm(null)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3">Odustani</button>
              <button onClick={() => createDeptMutation.mutate({ name: deptForm.name, shortName: deptForm.shortName || undefined })} disabled={createDeptMutation.isPending} className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50">Kreiraj</button>
            </div>
          </div>
        </div>
      )}

      {chairForm && selectedDeptId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-80 rounded border border-border bg-ink-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-txt-1">Nova katedra</h3>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Naziv</label>
              <input className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1" value={chairForm.name} onChange={(e) => setChairForm({ ...chairForm, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Kratko ime (opciono)</label>
              <input className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1" value={chairForm.shortName} onChange={(e) => setChairForm({ ...chairForm, shortName: e.target.value })} />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setChairForm(null)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3">Odustani</button>
              <button onClick={() => createChairMutation.mutate({ name: chairForm.name, shortName: chairForm.shortName || undefined })} disabled={createChairMutation.isPending} className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50">Kreiraj</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

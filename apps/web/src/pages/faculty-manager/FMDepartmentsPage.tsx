import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";

interface Department { id: number; name: string; shortName: string | null; }
interface Chair { id: number; name: string; shortName: string | null; }

export default function FMDepartmentsPage() {
  const qc = useQueryClient();
  const [selectedDept, setSelectedDept] = useState<number | null>(null);
  const [deptForm, setDeptForm] = useState<{ name: string; shortName: string } | null>(null);
  const [chairForm, setChairForm] = useState<{ name: string; shortName: string } | null>(null);

  const { data: departments = [], isLoading } = useQuery<Department[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((r) => r.data),
  });

  const { data: chairs = [] } = useQuery<Chair[]>({
    queryKey: ["fm", "chairs", selectedDept],
    queryFn: () => facultyManagerService.getChairs(selectedDept!).then((r) => r.data),
    enabled: selectedDept != null,
  });

  const createDeptMutation = useMutation({
    mutationFn: (data: { name: string; shortName?: string }) => facultyManagerService.createDepartment(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "departments"] }); setDeptForm(null); },
  });

  const createChairMutation = useMutation({
    mutationFn: (data: { departmentId: number; name: string; shortName?: string }) => facultyManagerService.createChair(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] }); setChairForm(null); },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: (id: number) => facultyManagerService.deleteDepartment(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fm", "departments"] }),
  });

  const deleteChairMutation = useMutation({
    mutationFn: (id: number) => facultyManagerService.deleteChair(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] }),
  });

  return (
    <Layout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-txt-1">Departmani i katedre</h1>
          <button
            onClick={() => setDeptForm({ name: "", shortName: "" })}
            className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100"
          >
            + Novi departman
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-txt-2">Departmani</h2>
            {isLoading && <div className="text-xs text-txt-4">Učitavanje...</div>}
            {departments.map((d) => (
              <div
                key={d.id}
                onClick={() => setSelectedDept(d.id === selectedDept ? null : d.id)}
                className={`flex cursor-pointer items-center justify-between rounded border p-3 transition-colors ${selectedDept === d.id ? "border-primary-300 bg-ink-300" : "border-border bg-ink-200 hover:bg-ink-300"}`}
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
            {departments.length === 0 && !isLoading && <div className="text-xs text-txt-4">Nema departmana</div>}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-txt-2">
                {selectedDept ? `Katedre` : "Odaberite departman"}
              </h2>
              {selectedDept && (
                <button
                  onClick={() => setChairForm({ name: "", shortName: "" })}
                  className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                >
                  + Katedra
                </button>
              )}
            </div>
            {selectedDept && chairs.map((ch) => (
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
            {selectedDept && chairs.length === 0 && <div className="text-xs text-txt-4">Nema katedri</div>}
          </div>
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
                <button onClick={() => createDeptMutation.mutate({ name: deptForm.name, shortName: deptForm.shortName || undefined })} className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100">Kreiraj</button>
              </div>
            </div>
          </div>
        )}

        {chairForm && selectedDept && (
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
                <button onClick={() => createChairMutation.mutate({ departmentId: selectedDept, name: chairForm.name, shortName: chairForm.shortName || undefined })} className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100">Kreiraj</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

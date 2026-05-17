import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { Table, Plus, X, Check, Trash } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface Department { id: number; name: string; shortName: string | null; }
interface Chair { id: number; name: string; shortName: string | null; }

const iS = "w-full px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300";
const labelCls = "block font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 mb-1.5";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className={labelCls}>{label}</label>{children}</div>;
}

export default function AdminDepartmentsPage() {
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [selectedFacId, setSelectedFacId] = useState<number | null>(null);
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [showDeptForm, setShowDeptForm] = useState(false);
  const [showChairForm, setShowChairForm] = useState(false);
  const [deptForm, setDeptForm] = useState({ name: "", shortName: "" });
  const [chairForm, setChairForm] = useState({ name: "", shortName: "" });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [], isLoading: loadingFac } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", selectedUnivId],
    queryFn: () => adminService.getFaculties(selectedUnivId!).then((r) => r.data),
    enabled: selectedUnivId != null,
  });

  const { data: departments = [], isLoading: loadingDept } = useQuery<Department[]>({
    queryKey: ["admin", "departments", selectedFacId],
    queryFn: () => adminService.getDepartmentsByFaculty(selectedFacId!).then((r) => r.data),
    enabled: selectedFacId != null,
  });

  const { data: chairs = [], isLoading: loadingChairs } = useQuery<Chair[]>({
    queryKey: ["admin", "chairs", selectedDeptId],
    queryFn: () => adminService.getChairsByDepartment(selectedDeptId!).then((r) => r.data),
    enabled: selectedDeptId != null,
  });

  const createDeptMutation = useMutation({
    mutationFn: () => adminService.createDepartment({ facultyId: selectedFacId!, name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); setShowDeptForm(false); setDeptForm({ name: "", shortName: "" }); },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteDepartment(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); if (selectedDeptId) setSelectedDeptId(null); },
  });

  const createChairMutation = useMutation({
    mutationFn: () => adminService.createChair({ departmentId: selectedDeptId!, name: chairForm.name, shortName: chairForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }); setShowChairForm(false); setChairForm({ name: "", shortName: "" }); },
  });

  const deleteChairMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteChair(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }),
  });

  return (
    <Layout wide>
      <div className="space-y-6">
        <PageHeader
          icon={<Table size={18} />}
          title="Departmani i katedre"
          subtitle="Hijerarhija organizacionih jedinica"
        />

        {/* Selectors */}
        <section>
          <SectionHeader num="00" title="ODABIR KONTEKSTA" />
          <div className="border border-border bg-ink-200 px-4 py-3 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">Univerzitet</label>
              <select className="px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
                style={{ minWidth: 220 }}
                value={selectedUnivId ?? ""}
                onChange={(e) => { setSelectedUnivId(e.target.value ? Number(e.target.value) : null); setSelectedFacId(null); setSelectedDeptId(null); setShowDeptForm(false); setShowChairForm(false); }}>
                <option value="">— Odaberi —</option>
                {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
              </select>
            </div>
            {selectedUnivId && (
              <div className="flex items-center gap-3">
                <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">Fakultet</label>
                {loadingFac ? (
                  <Skeleton className="h-9 w-48" />
                ) : (
                  <select className="px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
                    style={{ minWidth: 220 }}
                    value={selectedFacId ?? ""}
                    onChange={(e) => { setSelectedFacId(e.target.value ? Number(e.target.value) : null); setSelectedDeptId(null); setShowDeptForm(false); setShowChairForm(false); }}>
                    <option value="">— Odaberi —</option>
                    {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
                  </select>
                )}
              </div>
            )}
          </div>
        </section>

        {selectedFacId && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Departments column */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <SectionHeader num="01" title="DEPARTMANI" />
                {!showDeptForm && (
                  <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => setShowDeptForm(true)}>Novi</Button>
                )}
              </div>

              {showDeptForm && (
                <div className="border-2 border-primary-300/40 bg-ink-200 p-4 space-y-3 animate-fade-in-up">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Naziv">
                      <input className={iS} value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} placeholder="Npr. Departman za računarstvo" />
                    </Field>
                    <Field label="Kratko ime (opciono)">
                      <input className={iS} value={deptForm.shortName} onChange={(e) => setDeptForm({ ...deptForm, shortName: e.target.value })} placeholder="Npr. DRC" />
                    </Field>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={() => setShowDeptForm(false)}>Odustani</Button>
                    <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={() => createDeptMutation.mutate()} loading={createDeptMutation.isPending}>Sačuvaj</Button>
                  </div>
                </div>
              )}

              <div className="border border-border">
                {loadingDept ? (
                  <div className="p-4 space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                ) : departments.length === 0 ? (
                  <div className="px-4 py-8 text-center text-txt-4 text-sm font-mono">Nema departmana</div>
                ) : departments.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => setSelectedDeptId(d.id === selectedDeptId ? null : d.id)}
                    className={`flex cursor-pointer items-center justify-between px-4 py-3 border-b border-border last:border-0 transition-colors ${selectedDeptId === d.id ? "bg-primary-300/10 border-l-2 border-l-primary-300" : "hover:bg-ink-300/50"}`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-txt-1">{d.name}</div>
                      {d.shortName && <div className="font-mono text-[10px] text-txt-4">{d.shortName}</div>}
                    </div>
                    <Button variant="outline-danger" size="xs" icon={<Trash size={12} />}
                      onClick={(e) => { e.stopPropagation(); if (window.confirm("Obrisati departman?")) deleteDeptMutation.mutate(d.id); }}>
                      Obriši
                    </Button>
                  </div>
                ))}
              </div>
            </section>

            {/* Chairs column */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <SectionHeader num="02" title={selectedDeptId ? "KATEDRE" : "ODABERITE DEPARTMAN"} />
                {selectedDeptId && !showChairForm && (
                  <Button variant="outline-secondary" size="xs" icon={<Plus size={12} />} onClick={() => setShowChairForm(true)}>Nova katedra</Button>
                )}
              </div>

              {selectedDeptId && showChairForm && (
                <div className="border-2 border-signal-400/40 bg-ink-200 p-4 space-y-3 animate-fade-in-up">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Naziv">
                      <input className={iS} value={chairForm.name} onChange={(e) => setChairForm({ ...chairForm, name: e.target.value })} placeholder="Npr. Katedra za softversko inženjerstvo" />
                    </Field>
                    <Field label="Kratko ime (opciono)">
                      <input className={iS} value={chairForm.shortName} onChange={(e) => setChairForm({ ...chairForm, shortName: e.target.value })} placeholder="Npr. KSI" />
                    </Field>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={() => setShowChairForm(false)}>Odustani</Button>
                    <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={() => createChairMutation.mutate()} loading={createChairMutation.isPending}>Sačuvaj</Button>
                  </div>
                </div>
              )}

              {!selectedDeptId ? (
                <div className="border border-border px-4 py-10 text-center text-txt-4 text-sm font-mono">Kliknite na departman za prikaz katedri</div>
              ) : (
                <div className="border border-border">
                  {loadingChairs ? (
                    <div className="p-4 space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                  ) : chairs.length === 0 ? (
                    <div className="px-4 py-8 text-center text-txt-4 text-sm font-mono">Nema katedri</div>
                  ) : chairs.map((ch) => (
                    <div key={ch.id} className="flex items-center justify-between px-4 py-3 border-b border-border last:border-0 hover:bg-ink-300/50 transition-colors">
                      <div>
                        <div className="text-sm font-semibold text-txt-1">{ch.name}</div>
                        {ch.shortName && <div className="font-mono text-[10px] text-txt-4">{ch.shortName}</div>}
                      </div>
                      <Button variant="outline-danger" size="xs" icon={<Trash size={12} />}
                        onClick={() => { if (window.confirm("Obrisati katedru?")) deleteChairMutation.mutate(ch.id); }}>
                        Obriši
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
}

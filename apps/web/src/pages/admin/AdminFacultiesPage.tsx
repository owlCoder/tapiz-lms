import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { Book, Plus, X, Check, Trash, Gear } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null; }

const PLAN_OPTS = ["starter", "pro", "institution"];
const PLAN_LABEL: Record<string, string> = { starter: "Starter", pro: "Pro", institution: "Institucija" };

function PlanBadge({ plan }: { plan: string }) {
  const cls = plan === "institution" ? "bg-primary-300/20 text-primary-300"
    : plan === "pro" ? "bg-signal-400/20 text-signal-400"
    : "bg-ink-400/60 text-txt-4";
  return <span className={`inline-block font-semibold font-mono text-[9px] tracking-[.1em] uppercase px-2 py-0.5 ${cls}`}>{PLAN_LABEL[plan] ?? plan}</span>;
}

function SkeletonRows({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} className="px-4 py-3">
              <Skeleton className={`h-4 ${j === 0 ? "w-48" : j === 1 ? "w-16" : "w-24"}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

const iS = "w-full px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300";
const labelCls = "block font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 mb-1.5";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className={labelCls}>{label}</label>{children}</div>;
}

type InlineForm = "create" | "license" | null;

export default function AdminFacultiesPage() {
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [inlineForm, setInlineForm] = useState<InlineForm>(null);
  const [licTarget, setLicTarget] = useState<Faculty | null>(null);
  const [createForm, setCreateForm] = useState({ name: "", shortName: "" });
  const [licForm, setLicForm] = useState({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [], isLoading } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", selectedUnivId],
    queryFn: () => adminService.getFaculties(selectedUnivId!).then((r) => r.data),
    enabled: selectedUnivId != null,
  });

  const createMutation = useMutation({
    mutationFn: () => adminService.createFaculty({ universityId: selectedUnivId!, name: createForm.name, shortName: createForm.shortName }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setInlineForm(null); },
  });

  const licenseMutation = useMutation({
    mutationFn: (facId: number) => adminService.setFacultyLicense(facId, { plan: licForm.plan, licenseActive: licForm.licenseActive, licenseExpiresAt: licForm.licenseExpiresAt || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setInlineForm(null); setLicTarget(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFaculty(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "faculties"] }),
  });

  const closeForm = () => { setInlineForm(null); setLicTarget(null); };

  const selectedUniv = universities.find((u) => u.id === selectedUnivId);

  return (
    <Layout wide>
      <div className="space-y-6">
        <PageHeader
          icon={<Book size={18} />}
          title="Fakulteti"
          subtitle={selectedUnivId ? `${faculties.length} fakulteta · ${selectedUniv?.name ?? ""}` : "Odaberi univerzitet za prikaz fakulteta"}
          action={
            selectedUnivId && (
              inlineForm === "create" ? (
                <Button variant="secondary" icon={<X size={14} />} onClick={closeForm}>Zatvori</Button>
              ) : (
                <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setCreateForm({ name: "", shortName: "" }); setInlineForm("create"); }}>Novi fakultet</Button>
              )
            )
          }
        />

        {/* University selector */}
        <section>
          <SectionHeader num="00" title="ODABIR UNIVERZITETA" />
          <div className="border border-border bg-ink-200 px-4 py-3 flex items-center gap-4">
            <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">Univerzitet</label>
            <select
              className="flex-1 max-w-xs px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
              value={selectedUnivId ?? ""}
              onChange={(e) => { setSelectedUnivId(e.target.value ? Number(e.target.value) : null); setInlineForm(null); }}
            >
              <option value="">— Odaberi —</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
            </select>
          </div>
        </section>

        {/* Inline create form */}
        {inlineForm === "create" && (
          <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="+" title="NOVI FAKULTET" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Naziv">
                <input className={iS} value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} placeholder="Npr. Fakultet tehničkih nauka" />
              </Field>
              <Field label="Kratko ime">
                <input className={iS} value={createForm.shortName} onChange={(e) => setCreateForm({ ...createForm, shortName: e.target.value })} placeholder="Npr. FTN" />
              </Field>
            </div>
            {createMutation.isError && <p className="text-warn text-xs font-mono">Greška pri kreiranju.</p>}
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" icon={<X size={14} />} onClick={closeForm}>Odustani</Button>
              <Button variant="primary" icon={<Check size={14} />} onClick={() => createMutation.mutate()} loading={createMutation.isPending}>Sačuvaj</Button>
            </div>
          </div>
        )}

        {/* Inline license form */}
        {inlineForm === "license" && licTarget && (
          <div className="border-2 border-signal-400/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="⚙" title={`LICENCA — ${licTarget.shortName}`} />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Plan">
                <select className={iS} value={licForm.plan} onChange={(e) => setLicForm({ ...licForm, plan: e.target.value })}>
                  {PLAN_OPTS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
                </select>
              </Field>
              <Field label="Licenca ističe (opciono)">
                <input type="date" className={iS} value={licForm.licenseExpiresAt} onChange={(e) => setLicForm({ ...licForm, licenseExpiresAt: e.target.value })} />
              </Field>
              <div className="flex items-center gap-3 pt-5">
                <input type="checkbox" id="licActive" checked={licForm.licenseActive} onChange={(e) => setLicForm({ ...licForm, licenseActive: e.target.checked })} className="accent-primary-300 w-4 h-4" />
                <label htmlFor="licActive" className="text-sm text-txt-2">Licenca aktivna</label>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" icon={<X size={14} />} onClick={closeForm}>Odustani</Button>
              <Button variant="primary" icon={<Check size={14} />} onClick={() => licenseMutation.mutate(licTarget.id)} loading={licenseMutation.isPending}>Sačuvaj</Button>
            </div>
          </div>
        )}

        {/* Table */}
        {selectedUnivId && (
          <section>
            <SectionHeader num="01" title="LISTA FAKULTETA" />
            <div className="border border-border">
              <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr className="border-b border-border bg-ink-300">
                    {["NAZIV", "KRATKO", "PLAN", "LICENCA", "AKCIJE"].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <SkeletonRows cols={5} />
                  ) : faculties.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema fakulteta</td></tr>
                  ) : faculties.map((f) => (
                    <tr key={f.id} className="border-t border-border hover:bg-ink-300/50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{f.name}</td>
                      <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{f.shortName}</td>
                      <td className="px-4 py-3"><PlanBadge plan={f.plan} /></td>
                      <td className="px-4 py-3">
                        {f.licenseActive
                          ? <span className="font-mono text-[9px] tracking-[.1em] uppercase text-signal-400">Aktivna</span>
                          : <span className="text-txt-4 text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <Button variant="outline-secondary" size="xs" icon={<Gear size={12} />} onClick={() => {
                            setLicForm({ plan: f.plan, licenseActive: f.licenseActive ?? false, licenseExpiresAt: f.licenseExpiresAt?.slice(0, 10) ?? "" });
                            setLicTarget(f);
                            setInlineForm("license");
                          }}>Licenca</Button>
                          <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => { if (window.confirm(`Obrisati "${f.name}"?`)) deleteMutation.mutate(f.id); }}>Obriši</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}

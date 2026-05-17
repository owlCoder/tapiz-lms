import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { Layers, Plus, X, Check, Edit, Trash, Gear } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";

interface University {
  id: number;
  name: string;
  shortName: string;
  city: string | null;
  plan: string;
  licenseActive: boolean | null;
  licenseExpiresAt: string | null;
  isActive: boolean | null;
}

type InlineForm = "create" | "edit" | "license" | null;

const PLAN_OPTS = ["starter", "pro", "institution"];
const PLAN_LABEL: Record<string, string> = { starter: "Starter", pro: "Pro", institution: "Institucija" };

function PlanBadge({ plan }: { plan: string }) {
  const cls = plan === "institution" ? "bg-primary-300/20 text-primary-300"
    : plan === "pro" ? "bg-signal-400/20 text-signal-400"
    : "bg-ink-400/60 text-txt-4";
  return (
    <span className={`inline-block font-semibold font-mono text-[9px] tracking-[.1em] uppercase px-2 py-0.5 ${cls}`}>
      {PLAN_LABEL[plan] ?? plan}
    </span>
  );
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
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

export default function AdminUniversitiesPage() {
  const qc = useQueryClient();
  const [inlineForm, setInlineForm] = useState<InlineForm>(null);
  const [editTarget, setEditTarget] = useState<University | null>(null);
  const [form, setForm] = useState({ name: "", shortName: "", city: "" });
  const [licForm, setLicForm] = useState({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });

  const { data: universities = [], isLoading } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => adminService.createUniversity({ name: form.name, shortName: form.shortName, city: form.city || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setInlineForm(null); },
  });

  const updateMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { name: form.name, shortName: form.shortName, city: form.city || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setInlineForm(null); setEditTarget(null); },
  });

  const licenseMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { plan: licForm.plan } as any),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setInlineForm(null); setEditTarget(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteUniversity(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "universities"] }),
  });

  const openCreate = () => { setForm({ name: "", shortName: "", city: "" }); setEditTarget(null); setInlineForm("create"); };
  const openEdit = (u: University) => { setForm({ name: u.name, shortName: u.shortName, city: u.city ?? "" }); setEditTarget(u); setInlineForm("edit"); };
  const openLicense = (u: University) => { setLicForm({ plan: u.plan, licenseActive: u.licenseActive ?? false, licenseExpiresAt: u.licenseExpiresAt?.slice(0, 10) ?? "" }); setEditTarget(u); setInlineForm("license"); };
  const closeForm = () => { setInlineForm(null); setEditTarget(null); };

  return (
    <Layout wide>
      <div className="space-y-6">
        <PageHeader
          icon={<Layers size={18} />}
          title="Univerziteti"
          subtitle={`${universities.length} ${universities.length === 1 ? "univerzitet" : "univerziteta"} · Upravljanje licencama i planovima`}
          action={
            inlineForm ? (
              <Button variant="secondary" icon={<X size={14} />} onClick={closeForm}>Zatvori</Button>
            ) : (
              <Button variant="primary" icon={<Plus size={14} />} onClick={openCreate}>Novi univerzitet</Button>
            )
          }
        />

        {/* Inline create form */}
        {inlineForm === "create" && (
          <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="+" title="NOVI UNIVERZITET" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Naziv">
                <input className={iS} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Npr. Univerzitet u Novom Sadu" />
              </Field>
              <Field label="Kratko ime">
                <input className={iS} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} placeholder="Npr. UNS" />
              </Field>
              <Field label="Grad (opciono)">
                <input className={iS} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Npr. Novi Sad" />
              </Field>
            </div>
            {createMutation.isError && <p className="text-warn text-xs font-mono">Greška pri kreiranju.</p>}
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" icon={<X size={14} />} onClick={closeForm}>Odustani</Button>
              <Button variant="primary" icon={<Check size={14} />} onClick={() => createMutation.mutate()} loading={createMutation.isPending}>Sačuvaj</Button>
            </div>
          </div>
        )}

        {/* Inline edit form */}
        {inlineForm === "edit" && editTarget && (
          <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="✎" title={`IZMENA — ${editTarget.shortName}`} />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Naziv">
                <input className={iS} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Kratko ime">
                <input className={iS} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
              </Field>
              <Field label="Grad (opciono)">
                <input className={iS} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" icon={<X size={14} />} onClick={closeForm}>Odustani</Button>
              <Button variant="primary" icon={<Check size={14} />} onClick={() => updateMutation.mutate(editTarget.id)} loading={updateMutation.isPending}>Sačuvaj</Button>
            </div>
          </div>
        )}

        {/* Inline license form */}
        {inlineForm === "license" && editTarget && (
          <div className="border-2 border-signal-400/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="⚙" title={`PLAN I LICENCA — ${editTarget.shortName}`} />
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
              <Button variant="primary" icon={<Check size={14} />} onClick={() => licenseMutation.mutate(editTarget.id)} loading={licenseMutation.isPending}>Sačuvaj</Button>
            </div>
          </div>
        )}

        {/* Table */}
        <section>
          <SectionHeader num="01" title="LISTA UNIVERZITETA" />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr className="border-b border-border bg-ink-300">
                  {["NAZIV", "KRATKO", "GRAD", "PLAN", "LICENCA", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <SkeletonRows cols={6} />
                ) : universities.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema univerziteta</td></tr>
                ) : universities.map((u) => (
                  <tr key={u.id} className="border-t border-border hover:bg-ink-300/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{u.name}</td>
                    <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{u.shortName}</td>
                    <td className="px-4 py-3 text-txt-3 text-[12px]">{u.city ?? "—"}</td>
                    <td className="px-4 py-3"><PlanBadge plan={u.plan} /></td>
                    <td className="px-4 py-3">
                      {u.licenseActive
                        ? <span className="font-mono text-[9px] tracking-[.1em] uppercase text-signal-400">Aktivna</span>
                        : <span className="text-txt-4 text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <Button variant="outline-secondary" size="xs" icon={<Edit size={12} />} onClick={() => openEdit(u)}>Izmeni</Button>
                        <Button variant="outline-secondary" size="xs" icon={<Gear size={12} />} onClick={() => openLicense(u)}>Licenca</Button>
                        <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => { if (window.confirm(`Obrisati "${u.name}"?`)) deleteMutation.mutate(u.id); }}>Obriši</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Layout>
  );
}

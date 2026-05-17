import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null; }

const PLANS = ["starter", "pro", "institution"];

type LicenseModal = { facultyId: number; plan: string; licenseActive: boolean; licenseExpiresAt: string };
type CreateForm = { universityId: number | ""; name: string; shortName: string };

export default function AdminFacultiesPage() {
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [licenseModal, setLicenseModal] = useState<LicenseModal | null>(null);
  const [createForm, setCreateForm] = useState<CreateForm | null>(null);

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
    mutationFn: (f: CreateForm) =>
      adminService.createFaculty({ universityId: Number(f.universityId), name: f.name, shortName: f.shortName }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setCreateForm(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFaculty(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "faculties"] }),
  });

  const licenseMutation = useMutation({
    mutationFn: (m: LicenseModal) =>
      adminService.setFacultyLicense(m.facultyId, {
        plan: m.plan,
        licenseActive: m.licenseActive,
        licenseExpiresAt: m.licenseExpiresAt || null,
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setLicenseModal(null); },
  });

  const planBadge = (plan: string) => {
    const cls = plan === "institution" ? "bg-primary-300/20 text-primary-300"
      : plan === "pro" ? "bg-signal-400/20 text-signal-400"
      : "bg-ink-300 text-txt-4";
    return <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${cls}`}>{plan}</span>;
  };

  return (
    <Layout>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-txt-1">Fakulteti</h1>
          <button
            onClick={() => setCreateForm({ universityId: selectedUnivId ?? "", name: "", shortName: "" })}
            className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100"
          >
            + Novi fakultet
          </button>
        </div>

        <div>
          <label className="block text-xs text-txt-4 mb-1">Odaberite univerzitet</label>
          <select
            className="rounded border border-border bg-ink-300 px-3 py-1.5 text-sm text-txt-1"
            value={selectedUnivId ?? ""}
            onChange={(e) => setSelectedUnivId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">— Odaberi —</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
            ))}
          </select>
        </div>

        {selectedUnivId && (
          isLoading ? (
            <div className="text-sm text-txt-4">Učitavanje...</div>
          ) : (
            <div className="overflow-x-auto rounded border border-border">
              <table className="w-full text-sm">
                <thead className="bg-ink-300 text-xs font-semibold uppercase text-txt-4">
                  <tr>
                    <th className="px-4 py-2 text-left">Naziv</th>
                    <th className="px-4 py-2 text-left">Kratko</th>
                    <th className="px-4 py-2 text-left">Plan</th>
                    <th className="px-4 py-2 text-left">Licenca</th>
                    <th className="px-4 py-2 text-left">Akcije</th>
                  </tr>
                </thead>
                <tbody>
                  {faculties.map((f) => (
                    <tr key={f.id} className="border-t border-border hover:bg-ink-300">
                      <td className="px-4 py-2 font-medium text-txt-1">{f.name}</td>
                      <td className="px-4 py-2 text-txt-3">{f.shortName}</td>
                      <td className="px-4 py-2">{planBadge(f.plan)}</td>
                      <td className="px-4 py-2">
                        {f.licenseActive
                          ? <span className="text-xs text-green-400">Aktivna</span>
                          : <span className="text-xs text-txt-4">—</span>}
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex gap-2">
                          <button
                            onClick={() => setLicenseModal({
                              facultyId: f.id,
                              plan: f.plan,
                              licenseActive: f.licenseActive ?? false,
                              licenseExpiresAt: f.licenseExpiresAt ? f.licenseExpiresAt.slice(0, 10) : "",
                            })}
                            className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                          >
                            Licenca
                          </button>
                          <button
                            onClick={() => { if (window.confirm("Obrisati fakultet?")) deleteMutation.mutate(f.id); }}
                            className="rounded bg-ink-300 px-2 py-1 text-xs text-warn hover:text-red-400"
                          >
                            Obriši
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {faculties.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-sm text-txt-4">Nema fakulteta</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* License Modal */}
      {licenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-80 rounded border border-border bg-ink-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-txt-1">Licenca fakulteta</h3>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Plan</label>
              <select
                className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                value={licenseModal.plan}
                onChange={(e) => setLicenseModal({ ...licenseModal, plan: e.target.value })}
              >
                {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="licActive"
                checked={licenseModal.licenseActive}
                onChange={(e) => setLicenseModal({ ...licenseModal, licenseActive: e.target.checked })}
                className="accent-primary-300"
              />
              <label htmlFor="licActive" className="text-sm text-txt-2">Licenca aktivna</label>
            </div>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Ističe (opciono)</label>
              <input
                type="date"
                className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                value={licenseModal.licenseExpiresAt}
                onChange={(e) => setLicenseModal({ ...licenseModal, licenseExpiresAt: e.target.value })}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setLicenseModal(null)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3">Odustani</button>
              <button
                onClick={() => licenseMutation.mutate(licenseModal)}
                disabled={licenseMutation.isPending}
                className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50"
              >
                Sačuvaj
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Faculty Modal */}
      {createForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-80 rounded border border-border bg-ink-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-txt-1">Novi fakultet</h3>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Univerzitet</label>
              <select
                className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                value={createForm.universityId}
                onChange={(e) => setCreateForm({ ...createForm, universityId: e.target.value ? Number(e.target.value) : "" })}
              >
                <option value="">— Odaberi —</option>
                {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Naziv</label>
              <input className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Kratko ime</label>
              <input className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1" value={createForm.shortName} onChange={(e) => setCreateForm({ ...createForm, shortName: e.target.value })} />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setCreateForm(null)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3">Odustani</button>
              <button
                onClick={() => createMutation.mutate(createForm)}
                disabled={createMutation.isPending || !createForm.universityId || !createForm.name}
                className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50"
              >
                Kreiraj
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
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

interface LicenseFormState {
  univId: number | null;
  plan: string;
  licenseActive: boolean;
  licenseExpiresAt: string;
}

export default function AdminUniversitiesPage() {
  const qc = useQueryClient();
  const [licenseForm, setLicenseForm] = useState<LicenseFormState | null>(null);

  const { data: universities = [], isLoading } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const licenseMutation = useMutation({
    mutationFn: (vars: { id: number; plan: string; licenseActive: boolean; licenseExpiresAt: string | null }) =>
      adminService.updateAssistantPlan(vars.id, vars.plan),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "universities"] });
      setLicenseForm(null);
    },
  });

  return (
    <Layout>
      <div className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-txt-1">Univerziteti</h1>

        {isLoading && <div className="text-sm text-txt-4">Učitavanje...</div>}

        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full text-sm">
            <thead className="bg-ink-300 text-xs font-semibold uppercase text-txt-4">
              <tr>
                <th className="px-4 py-2 text-left">Naziv</th>
                <th className="px-4 py-2 text-left">Kratko</th>
                <th className="px-4 py-2 text-left">Grad</th>
                <th className="px-4 py-2 text-left">Plan</th>
                <th className="px-4 py-2 text-left">Licenca</th>
                <th className="px-4 py-2 text-left">Akcije</th>
              </tr>
            </thead>
            <tbody>
              {universities.map((u) => (
                <tr key={u.id} className="border-t border-border hover:bg-ink-300">
                  <td className="px-4 py-2 font-medium text-txt-1">{u.name}</td>
                  <td className="px-4 py-2 text-txt-3">{u.shortName}</td>
                  <td className="px-4 py-2 text-txt-3">{u.city ?? "—"}</td>
                  <td className="px-4 py-2">
                    <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${
                      u.plan === "institution" ? "bg-primary-300/20 text-primary-300" :
                      u.plan === "pro" ? "bg-signal-400/20 text-signal-400" :
                      "bg-ink-300 text-txt-4"
                    }`}>
                      {u.plan}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    {u.licenseActive ? (
                      <span className="text-xs text-green-400">Aktivna</span>
                    ) : (
                      <span className="text-xs text-txt-4">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => setLicenseForm({ univId: u.id, plan: u.plan, licenseActive: u.licenseActive ?? false, licenseExpiresAt: u.licenseExpiresAt?.slice(0, 10) ?? "" })}
                      className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                    >
                      Licenca
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {licenseForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="w-96 rounded border border-border bg-ink-200 p-6 space-y-4">
              <h2 className="text-sm font-bold text-txt-1">Licenca univerziteta</h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-txt-4 mb-1">Plan</label>
                  <select
                    className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                    value={licenseForm.plan}
                    onChange={(e) => setLicenseForm({ ...licenseForm, plan: e.target.value })}
                  >
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                    <option value="institution">Institucija</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="licActive" checked={licenseForm.licenseActive}
                    onChange={(e) => setLicenseForm({ ...licenseForm, licenseActive: e.target.checked })} />
                  <label htmlFor="licActive" className="text-sm text-txt-2">Aktivna</label>
                </div>
                <div>
                  <label className="block text-xs text-txt-4 mb-1">Ističe (prazno = bez isteka)</label>
                  <input type="date" className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                    value={licenseForm.licenseExpiresAt}
                    onChange={(e) => setLicenseForm({ ...licenseForm, licenseExpiresAt: e.target.value })} />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setLicenseForm(null)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3 hover:text-txt-1">Odustani</button>
                <button
                  onClick={() => licenseMutation.mutate({ id: licenseForm.univId!, plan: licenseForm.plan, licenseActive: licenseForm.licenseActive, licenseExpiresAt: licenseForm.licenseExpiresAt || null })}
                  className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100"
                >
                  Sačuvaj
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

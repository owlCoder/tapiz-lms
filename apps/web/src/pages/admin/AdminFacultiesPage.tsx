import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; plan: string; licenseActive: boolean | null; }

export default function AdminFacultiesPage() {
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [], isLoading } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", selectedUnivId],
    queryFn: () => adminService.getFaculties(selectedUnivId!).then((r) => r.data),
    enabled: selectedUnivId != null,
  });

  return (
    <Layout>
      <div className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-txt-1">Fakulteti</h1>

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
                  </tr>
                </thead>
                <tbody>
                  {faculties.map((f) => (
                    <tr key={f.id} className="border-t border-border hover:bg-ink-300">
                      <td className="px-4 py-2 font-medium text-txt-1">{f.name}</td>
                      <td className="px-4 py-2 text-txt-3">{f.shortName}</td>
                      <td className="px-4 py-2">
                        <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${
                          f.plan === "institution" ? "bg-primary-300/20 text-primary-300" :
                          f.plan === "pro" ? "bg-signal-400/20 text-signal-400" :
                          "bg-ink-300 text-txt-4"
                        }`}>{f.plan}</span>
                      </td>
                      <td className="px-4 py-2">
                        {f.licenseActive ? <span className="text-xs text-green-400">Aktivna</span> : <span className="text-xs text-txt-4">—</span>}
                      </td>
                    </tr>
                  ))}
                  {faculties.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-sm text-txt-4">Nema fakulteta</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </Layout>
  );
}

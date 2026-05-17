import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { adminService } from "../../features/admin/services/adminService";

interface FacultyManager {
  id: number;
  facultyId: number;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean | null;
  createdAt: string | null;
}

export default function AdminFacultyManagersPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ facultyId: "", email: "", firstName: "", lastName: "", password: "" });

  const { data: managers = [], isLoading } = useQuery<FacultyManager[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: object) => adminService.createFacultyManager(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] });
      setShowCreate(false);
      setForm({ facultyId: "", email: "", firstName: "", lastName: "", password: "" });
    },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      adminService.activateFacultyManager(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFacultyManager(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }),
  });

  return (
    <Layout>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-txt-1">Faculty Menadžeri</h1>
          <button
            onClick={() => setShowCreate(true)}
            className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100"
          >
            + Novi menadžer
          </button>
        </div>

        {isLoading && <div className="text-sm text-txt-4">Učitavanje...</div>}

        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full text-sm">
            <thead className="bg-ink-300 text-xs font-semibold uppercase text-txt-4">
              <tr>
                <th className="px-4 py-2 text-left">Ime</th>
                <th className="px-4 py-2 text-left">Email</th>
                <th className="px-4 py-2 text-left">Fakultet ID</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Akcije</th>
              </tr>
            </thead>
            <tbody>
              {managers.map((m) => (
                <tr key={m.id} className="border-t border-border hover:bg-ink-300">
                  <td className="px-4 py-2 font-medium text-txt-1">{m.firstName} {m.lastName}</td>
                  <td className="px-4 py-2 text-txt-3">{m.email}</td>
                  <td className="px-4 py-2 text-txt-3">{m.facultyId}</td>
                  <td className="px-4 py-2">
                    {m.isActive ? (
                      <span className="text-xs text-green-400">Aktivan</span>
                    ) : (
                      <span className="text-xs text-warn">Neaktivan</span>
                    )}
                  </td>
                  <td className="px-4 py-2 flex gap-2">
                    <button
                      onClick={() => activateMutation.mutate({ id: m.id, isActive: !m.isActive })}
                      className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                    >
                      {m.isActive ? "Deaktiviraj" : "Aktiviraj"}
                    </button>
                    <button
                      onClick={() => { if (window.confirm("Obrisati menadžera?")) deleteMutation.mutate(m.id); }}
                      className="rounded bg-ink-300 px-2 py-1 text-xs text-warn hover:text-red-400"
                    >
                      Obriši
                    </button>
                  </td>
                </tr>
              ))}
              {managers.length === 0 && !isLoading && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-sm text-txt-4">Nema menadžera</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="w-96 rounded border border-border bg-ink-200 p-6 space-y-4">
              <h2 className="text-sm font-bold text-txt-1">Novi faculty menadžer</h2>
              <div className="space-y-3">
                {[
                  { field: "facultyId", label: "Faculty ID", type: "number" },
                  { field: "email", label: "Email", type: "email" },
                  { field: "firstName", label: "Ime", type: "text" },
                  { field: "lastName", label: "Prezime", type: "text" },
                  { field: "password", label: "Lozinka", type: "password" },
                ].map(({ field, label, type }) => (
                  <div key={field}>
                    <label className="block text-xs text-txt-4 mb-1">{label}</label>
                    <input
                      type={type}
                      className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                      value={(form as any)[field]}
                      onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowCreate(false)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3 hover:text-txt-1">Odustani</button>
                <button
                  onClick={() => createMutation.mutate({ ...form, facultyId: Number(form.facultyId) })}
                  disabled={createMutation.isPending}
                  className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50"
                >
                  Kreiraj
                </button>
              </div>
              {createMutation.isError && (
                <p className="text-xs text-warn">Greška pri kreiranju. Proverite podatke.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

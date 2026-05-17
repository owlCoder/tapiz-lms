import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";

interface Assistant {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isActive?: boolean;
}

export default function FMAssistantsPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });

  const { data: assistants = [], isLoading } = useQuery<Assistant[]>({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: object) => facultyManagerService.createAssistant(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "assistants"] });
      setShowCreate(false);
      setForm({ firstName: "", lastName: "", email: "", password: "" });
    },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      facultyManagerService.activateAssistant(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fm", "assistants"] }),
  });

  return (
    <Layout>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-txt-1">Asistenti fakulteta</h1>
          <button
            onClick={() => setShowCreate(true)}
            className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100"
          >
            + Novi asistent
          </button>
        </div>

        {isLoading && <div className="text-sm text-txt-4">Učitavanje...</div>}

        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full text-sm">
            <thead className="bg-ink-300 text-xs font-semibold uppercase text-txt-4">
              <tr>
                <th className="px-4 py-2 text-left">Ime i prezime</th>
                <th className="px-4 py-2 text-left">Email</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Akcije</th>
              </tr>
            </thead>
            <tbody>
              {(assistants as any[]).map((a) => (
                <tr key={a.id} className="border-t border-border hover:bg-ink-300">
                  <td className="px-4 py-2 font-medium text-txt-1">{a.firstName} {a.lastName}</td>
                  <td className="px-4 py-2 text-txt-3">{a.email}</td>
                  <td className="px-4 py-2">
                    {a.isActive !== false ? <span className="text-xs text-green-400">Aktivan</span> : <span className="text-xs text-warn">Neaktivan</span>}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => activateMutation.mutate({ id: a.id, isActive: !a.isActive })}
                      className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                    >
                      {a.isActive !== false ? "Deaktiviraj" : "Aktiviraj"}
                    </button>
                  </td>
                </tr>
              ))}
              {assistants.length === 0 && !isLoading && (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-sm text-txt-4">Nema asistenata</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="w-96 rounded border border-border bg-ink-200 p-6 space-y-4">
              <h2 className="text-sm font-bold text-txt-1">Novi asistent</h2>
              <div className="space-y-3">
                {[
                  { field: "firstName", label: "Ime", type: "text" },
                  { field: "lastName", label: "Prezime", type: "text" },
                  { field: "email", label: "Email", type: "email" },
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
                  onClick={() => createMutation.mutate(form)}
                  disabled={createMutation.isPending}
                  className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50"
                >
                  Kreiraj
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

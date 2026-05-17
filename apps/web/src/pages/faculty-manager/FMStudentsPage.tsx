import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";

export default function FMStudentsPage() {
  const qc = useQueryClient();

  const { data: students = [], isLoading } = useQuery({
    queryKey: ["fm", "students"],
    queryFn: () => facultyManagerService.getStudents().then((r) => r.data),
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      facultyManagerService.activateStudent(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fm", "students"] }),
  });

  return (
    <Layout>
      <div className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-txt-1">Studenti fakulteta</h1>

        {isLoading && <div className="text-sm text-txt-4">Učitavanje...</div>}

        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full text-sm">
            <thead className="bg-ink-300 text-xs font-semibold uppercase text-txt-4">
              <tr>
                <th className="px-4 py-2 text-left">Ime i prezime</th>
                <th className="px-4 py-2 text-left">Email</th>
                <th className="px-4 py-2 text-left">Smer</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Akcije</th>
              </tr>
            </thead>
            <tbody>
              {(students as any[]).map((s) => (
                <tr key={s.id} className="border-t border-border hover:bg-ink-300">
                  <td className="px-4 py-2 font-medium text-txt-1">{s.firstName} {s.lastName}</td>
                  <td className="px-4 py-2 text-txt-3">{s.email}</td>
                  <td className="px-4 py-2 text-txt-3">{s.smer}</td>
                  <td className="px-4 py-2">
                    {s.isActive ? <span className="text-xs text-green-400">Aktivan</span> : <span className="text-xs text-warn">Neaktivan</span>}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => activateMutation.mutate({ id: s.id, isActive: !s.isActive })}
                      className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                    >
                      {s.isActive ? "Deaktiviraj" : "Aktiviraj"}
                    </button>
                  </td>
                </tr>
              ))}
              {(students as any[]).length === 0 && !isLoading && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-sm text-txt-4">Nema studenata</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

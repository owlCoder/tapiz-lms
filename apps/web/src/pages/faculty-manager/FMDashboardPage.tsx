import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";

export default function FMDashboardPage() {
  const { user } = useAuth();

  const { data: assistants = [] } = useQuery({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });

  const { data: students = [] } = useQuery({
    queryKey: ["fm", "students"],
    queryFn: () => facultyManagerService.getStudents().then((r) => r.data),
  });

  const stats = [
    { label: "Asistenti", value: (assistants as any[]).length },
    { label: "Studenti", value: (students as any[]).length },
  ];

  return (
    <Layout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-txt-1">Faculty Manager</h1>
          <p className="mt-1 text-sm text-txt-4">
            {user?.firstName} {user?.lastName}
            {user?.facultyShortName ? ` · ${user.facultyShortName}` : ""}
            {user?.universityShortName ? ` · ${user.universityShortName}` : ""}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded border border-border bg-ink-200 p-4">
              <div className="text-2xl font-bold text-txt-1">{s.value}</div>
              <div className="mt-0.5 text-xs text-txt-4">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}

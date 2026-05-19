import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { UserCheck, UserMinus } from "../../shared/components/icons";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";
import { InfoBanner, SearchBar } from "../../features/admin/components/shared";
import { FMStudentTableRow, type FMStudentRow } from "../../features/facultyManager/components/students/FMStudentTableRow";
import { FMStudentSkeletonRows } from "../../features/facultyManager/components/students/FMStudentSkeletonRows";

export default function FMStudentsPage() {
  const qc = useQueryClient();
  const [confirmToggle, setConfirmToggle] = useState<FMStudentRow | null>(null);
  const [search, setSearch] = useState("");

  const { data: students = [], isLoading } = useQuery<FMStudentRow[]>({
    queryKey: ["fm", "students"],
    queryFn: () => facultyManagerService.getStudents().then((r) => r.data),
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => facultyManagerService.activateStudent(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "students"] }); setConfirmToggle(null); },
  });

  const filtered = search.trim()
    ? students.filter((s) => `${s.firstName} ${s.lastName} ${s.email}`.toLowerCase().includes(search.trim().toLowerCase()))
    : students;

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<UserCheck size={18} />}
          title="Studenti fakulteta"
          subtitle={`Pregled i aktivacija · ${students.length} studenata`}
        />

        <InfoBanner text="Pregled svih studenata fakulteta sa mogućnošću pretrage i promene statusa naloga." />

        <SearchBar value={search} onChange={setSearch} placeholder="Pretraga po imenu ili email-u..." width={340} />

        <section>
          <SectionHeader num="01" title="LISTA STUDENATA" />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {["IME I PREZIME", "EMAIL", "SMER / INDEKS", "STATUS", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <FMStudentSkeletonRows /> : filtered.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema studenata</td></tr>
                ) : filtered.map((s) => (
                  <FMStudentTableRow key={s.id} s={s} onToggleActive={setConfirmToggle} />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive !== false ? `Deaktivirati ${confirmToggle.firstName} ${confirmToggle.lastName}?` : `Aktivirati ${confirmToggle.firstName} ${confirmToggle.lastName}?`}
          description={confirmToggle.isActive !== false ? "Student neće moći da se prijavi na sistem." : "Student će ponovo moći da se prijavi na sistem."}
          confirmLabel={confirmToggle.isActive !== false ? "Deaktiviraj" : "Aktiviraj"}
          danger={confirmToggle.isActive !== false}
          icon={confirmToggle.isActive !== false ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activateMutation.isPending}
          onConfirm={() => activateMutation.mutate({ id: confirmToggle.id, isActive: !(confirmToggle.isActive !== false) })}
          onCancel={() => setConfirmToggle(null)}
        />
      )}
    </Layout>
  );
}

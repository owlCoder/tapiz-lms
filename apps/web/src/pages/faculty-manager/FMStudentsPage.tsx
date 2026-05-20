import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { UserCheck, UserMinus } from "../../shared/components/icons";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { SearchInput } from "../../shared/components/shared/SearchInput";
import { FMStudentTableRow, type FMStudentRow } from "../../features/facultyManager/components/students/FMStudentTableRow";
import { FMStudentSkeletonRows } from "../../features/facultyManager/components/students/FMStudentSkeletonRows";

export default function FMStudentsPage() {
  const { t } = useTranslation("admin");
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
          title={t("fm.students.title")}
          subtitle={t("fm.students.subtitle", { count: students.length })}
        />

        <InfoBanner text={t("fm.students.info")} />

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("shared.searchPlaceholder")}
          style={{ width: 340 }}
          inputClassName="w-full pr-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
          iconClassName="text-txt-4"
          clearable={false}
        />

        <section>
          <SectionHeader num="01" title={t("students.section")} />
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
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("students.empty")}</td></tr>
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
          title={confirmToggle.isActive !== false ? t("fm.students.confirm.deactivateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName }) : t("fm.students.confirm.activateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName })}
          description={confirmToggle.isActive !== false ? t("fm.students.confirm.deactivateDesc") : t("fm.students.confirm.activateDesc")}
          confirmLabel={confirmToggle.isActive !== false ? t("fm.students.confirm.deactivateLabel") : t("fm.students.confirm.activateLabel")}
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

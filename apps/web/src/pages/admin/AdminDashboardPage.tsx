import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, University as UniversityIcon, UserCheck, Users } from "@tapizlabs/ui";
import { adminRoutes } from "../../app/routing/routeCatalog";
import { adminService, InstitutionSummaryPanel, useUniversities } from "../../features/admin";
import { AuditLogList, auditService, type AuditPageResult } from "../../features/audit";
import { useAuth } from "../../features/auth";
import { StatusPanel } from "../../features/dashboard";
import { useNamespace } from "../../i18n/useNamespace";
import { DayTitle } from "../../shared/components/ui/days/DayTitle";
import { FigureLink } from "../../shared/components/ui/FigureLink";

interface PageResult { total: number; }

export default function AdminDashboardPage() {
  const { t } = useTranslation("dashboard");
  useNamespace("audit");
  const { user } = useAuth();
  const [now] = useState(() => new Date());
  const { data: universities } = useUniversities();
  const { data: assistants } = useQuery<PageResult>({
    queryKey: ["admin", "assistants", 1, ""],
    queryFn: () => adminService.getAssistants(1, 1, "").then((r) => r.data),
  });
  const { data: students } = useQuery<PageResult>({
    queryKey: ["admin", "students", 1, ""],
    queryFn: () => adminService.getStudents(1, 1, "").then((r) => r.data),
  });
  const { data: managers } = useQuery<unknown[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });
  const { data: audit, isLoading: auditLoading } = useQuery<AuditPageResult>({
    queryKey: ["audit", "recent"],
    queryFn: () => auditService.getAll(1, 8).then((r) => r.data),
  });

  return (
    <div className="flex flex-col gap-3 pb-6">
      <DayTitle now={now} firstName={user?.firstName ?? "Admin"}>{null}</DayTitle>
      <div data-help="numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <FigureLink to={adminRoutes.institutions} label={t("admin.modules.institutions")} value={universities?.length ?? "-"} icon={<UniversityIcon size={16} />} hint={t("admin.modules.institutionsDesc")} />
        <FigureLink to={adminRoutes.managers} label={t("admin.modules.managers")} value={managers?.length ?? "-"} icon={<Briefcase size={16} />} hint={t("admin.modules.managersDesc")} />
        <FigureLink to={adminRoutes.assistants} label={t("admin.modules.assistants")} value={assistants?.total ?? "-"} icon={<Users size={16} />} hint={t("admin.modules.assistantsDesc")} />
        <FigureLink to={adminRoutes.students} label={t("admin.modules.students")} value={students?.total ?? "-"} icon={<UserCheck size={16} />} hint={t("admin.modules.studentsDesc")} />
      </div>
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <div data-help="system" className="grid min-w-0"><StatusPanel /></div>
          <InstitutionSummaryPanel />
        </div>
        <AuditLogList entries={audit?.data ?? []} total={audit?.total} isLoading={auditLoading} />
      </div>
    </div>
  );
}

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { Pagination } from "../../shared/components/shared/Pagination";
import { History } from "../../shared/components/icons";
import { AuditLogTable, AuditActionFilter, auditService } from "../../features/audit";
import type { AuditPageResult } from "../../features/audit";
import { adminService } from "../../features/admin";
import type { University } from "../../features/admin";
import type { Faculty } from "../../features/admin";

export default function AdminAuditPage() {
  const { t } = useTranslation("audit");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [universityId, setUniversityId] = useState<number | undefined>(undefined);
  const [facultyId, setFacultyId] = useState<number | undefined>(undefined);

  const { data: universities } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data as University[]),
  });

  const { data: faculties } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", universityId],
    queryFn: () => adminService.getFaculties(universityId!).then((r) => r.data as Faculty[]),
    enabled: universityId !== undefined,
  });

  function handleUniversityChange(val: string) {
    const id = val ? Number(val) : undefined;
    setUniversityId(id);
    setFacultyId(undefined);
    setPage(1);
  }

  function handleFacultyChange(val: string) {
    setFacultyId(val ? Number(val) : undefined);
    setPage(1);
  }

  const { data, isLoading } = useQuery<AuditPageResult>({
    queryKey: ["audit", "all", page, action, universityId, facultyId],
    queryFn: () => auditService.getAll(page, 50, action || undefined, universityId, facultyId).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const selectClass = "h-8 px-2 text-xs font-mono bg-ink-200 border border-border text-txt-2 rounded focus:outline-none";

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<History size={18} />}
          title={t("pageTitle")}
          subtitle={t("subtitle", { count: data?.total ?? "—" })}
        />

        <div className="flex items-center gap-3 flex-wrap">
          <AuditActionFilter value={action} onChange={(v) => { setAction(v); setPage(1); }} />

          <select
            value={universityId ?? ""}
            onChange={(e) => handleUniversityChange(e.target.value)}
            className={selectClass}
          >
            <option value="">{t("filter.allUniversities")}</option>
            {universities?.map((u) => (
              <option key={u.id} value={u.id}>{u.shortName}</option>
            ))}
          </select>

          <select
            value={facultyId ?? ""}
            onChange={(e) => handleFacultyChange(e.target.value)}
            disabled={universityId === undefined}
            className={selectClass}
          >
            <option value="">{t("filter.allFaculties")}</option>
            {faculties?.map((f) => (
              <option key={f.id} value={f.id}>{f.shortName}</option>
            ))}
          </select>
        </div>

        <AuditLogTable entries={data?.data ?? []} isLoading={isLoading} />

        <Pagination
          page={page}
          totalPages={data?.totalPages ?? 1}
          totalItems={data?.total}
          pageSize={50}
          onChange={setPage}
        />
      </div>
    </Layout>
  );
}

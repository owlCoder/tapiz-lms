import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { Pagination } from "../../shared/components/shared/Pagination";
import { History } from "../../shared/components/icons";
import { AuditLogTable, AuditActionFilter, auditService } from "../../features/audit";
import type { AuditPageResult } from "../../features/audit";

export default function AssistantAuditPage() {
  const { t } = useTranslation("audit");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");

  const { data, isLoading } = useQuery<AuditPageResult>({
    queryKey: ["audit", "faculty", page, action],
    queryFn: () => auditService.getForFaculty(page, 50, action || undefined).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<History size={18} />}
          title={t("pageTitle")}
          subtitle={t("subtitleFaculty", { count: data?.total ?? "—" })}
        />

        <div className="flex items-center gap-3">
          <AuditActionFilter value={action} onChange={(v) => { setAction(v); setPage(1); }} scope="faculty" />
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

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { Pagination } from "../../shared/components/shared/Pagination";
import { AuditActionFilter, AuditLogList, auditService } from "../../features/audit";
import type { AuditPageResult } from "../../features/audit";

export default function FMAuditPage() {
  const { t } = useTranslation("audit");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");

  const { data, isLoading } = useQuery<AuditPageResult>({
    queryKey: ["audit", "my-faculty", page, action],
    queryFn: () => auditService.getForMyFaculty(page, 50, action || undefined).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  return (
    <div className="flex min-w-0 flex-col gap-3 pb-6">
      <ScreenTitle title={t("pageTitle")} subtitle={t("subtitleFaculty")} />

      <AuditLogList
        entries={data?.data ?? []}
        total={data?.total}
        isLoading={isLoading}
        filters={<AuditActionFilter value={action} onChange={(v) => { setAction(v); setPage(1); }} scope="faculty" />}
      />
      <Pagination page={page} totalPages={data?.totalPages ?? 1} totalItems={data?.total} pageSize={50} onChange={setPage} />
    </div>
  );
}

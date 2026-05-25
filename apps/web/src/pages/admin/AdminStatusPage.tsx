import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { Plus, Zap } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { IncidentRow, NewIncidentForm, type Incident } from "../../features/admin/status";

export default function AdminStatusPage() {
  const { t } = useTranslation("admin");
  const [showNew, setShowNew] = useState(false);

  const { data: incidents = [], isLoading } = useQuery<Incident[]>({
    queryKey: ["admin", "incidents"],
    queryFn: () => adminService.getAdminIncidents().then((r) => r.data),
  });

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Zap size={18} />}
          title={t("status.pageTitle")}
          subtitle={t("status.subtitle")}
          action={
            <Button variant="primary" size="md" icon={<Plus size={14} />} onClick={() => setShowNew((v) => !v)}>
              {t("status.newIncident")}
            </Button>
          }
        />

        <InfoBanner text={t("status.info")} />

        <section>
          <SectionHeader num="01" title={t("status.sectionList")} />

          {showNew && <NewIncidentForm onClose={() => setShowNew(false)} />}

          {isLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : incidents.length === 0 ? (
            <div
              className="px-5 py-10 text-center font-mono text-sm"
              style={{ color: "var(--color-txt-4)", background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}
            >
              {t("status.noIncidents")}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {incidents.map((inc) => (
                <div key={inc.id} style={{ border: "1px solid var(--color-border)" }}>
                  <IncidentRow incident={inc} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}

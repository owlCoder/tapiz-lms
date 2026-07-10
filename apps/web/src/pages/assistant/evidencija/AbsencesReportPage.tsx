import { useState } from "react";
import { InfoBanner } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { PageHeader } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
import { AbsencePanel } from "../../../features/attendance";
import { PlanGate } from "../../../features/plan";
import { UserMinus } from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";

export default function AbsencesReportPage() {
  const { t } = useTranslation("calendar");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [subject, setSubject]     = useState<Subject | null>(null);

  return (
    <Layout wide>
      <PlanGate feature="absence_reports">
        <div className="space-y-6">
          <PageHeader
            title={t("absences.title")}
            subtitle={t("absences.subtitle")}
            icon={<UserMinus size={22} className="text-primary-300 mt-0.5" />}
          />

          <InfoBanner text={t("absences.info")} />

          <SubjectSelector
            value={subjectId}
            onChange={setSubjectId}
            onSubjectChange={setSubject}
            role="assistant"
            className="w-full"
          />

          {!subject ? (
            <EmptyState
              icon={<UserMinus size={28} />}
              message={t("absences.selectSubject")}
            />
          ) : (
            <AbsencePanel subject={subject} />
          )}
        </div>
      </PlanGate>
    </Layout>
  );
}



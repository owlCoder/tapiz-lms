import { useState } from "react";
import { InfoBanner } from "../../../shared/components/shared/InfoBanner";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { AbsencePanel } from "../../../features/attendance/components/qr/AbsencePanel";
import { UserMinus } from "../../../shared/components/icons";
import type { Subject } from "../../../shared/models/Subject";

export default function AbsencesReportPage() {
  const { t } = useTranslation("calendar");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [subject, setSubject]     = useState<Subject | null>(null);

  return (
    <Layout wide>
      <div className="space-y-6">
        <PageHeader
          title={t("absences.title")}
          subtitle={t("absences.subtitle")}
          icon={<UserMinus size={22} className="text-primary-600 mt-0.5" />}
          action={
            <SubjectSelector
              value={subjectId}
              onChange={setSubjectId}
              onSubjectChange={setSubject}
              role="assistant"
              className="sm:w-90"
            />
          }
        />

        <InfoBanner text={t("absences.info")} />

        {!subject ? (
          <EmptyState
            icon={<UserMinus size={28} />}
            message={t("absences.selectSubject")}
          />
        ) : (
          <AbsencePanel subject={subject} />
        )}
      </div>
    </Layout>
  );
}

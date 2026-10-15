import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { EmptyState } from "@tapizlabs/ui";
import { AbsencePanel } from "../../../features/attendance";
import { PlanGate } from "../../../features/plan";
import { UserMinus } from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";
import { useMySubjects } from "../../../features/subjects";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

export default function AbsencesReportPage() {
  const { t } = useTranslation("calendar");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [subject, setSubject]     = useState<Subject | null>(null);
  const { data: subjects = [], isLoading: subjectsLoading } = useMySubjects();
  const initialSubjectLoading = subjectsLoading || (subject === null && subjects.length > 0);

  return (
      <PlanGate feature="absence_reports" header={{ icon: <UserMinus size={22} />, title: t("absences.title"), subtitle: t("absences.subtitle") }}>
        <div className="space-y-6">
          <PageHeader
            title={t("absences.title")}
            subtitle={t("absences.subtitle")}
            icon={<UserMinus size={22} />}
            aside={(
              <SubjectSelector
                value={subjectId}
                onChange={setSubjectId}
                onSubjectChange={setSubject}
                role="assistant"
                className="w-full"
                showLoadingState={false}
              />
            )}
          />

          {initialSubjectLoading ? (
            <PageLoadingState />
          ) : !subject ? (
            <EmptyState glyph="attendance"
              icon={<UserMinus size={28} />}
              message={t("absences.selectSubject")}
            />
          ) : (
            <AbsencePanel subject={subject} />
          )}
        </div>
      </PlanGate>
  );
}

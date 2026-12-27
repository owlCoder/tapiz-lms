import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Plus } from "@tapizlabs/ui";
import { AssistantExamsPanel } from "../../../features/exams";
import { TeachingSubjectPage } from "../../../features/subjects";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";

export default function ExamsPage() {
  const { t } = useTranslation("subjects");
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <TeachingSubjectPage title={t("examsPage.title")}>
      {(subject) => (
        <>
          <ScreenTitle title={t("examsPage.title")}>
            <Button variant="primary" icon={<Plus size={16} />} onClick={() => setCreateOpen(true)}>{t("exams.newTerm")}</Button>
          </ScreenTitle>
          <AssistantExamsPanel subjectId={subject.id} subjectName={subject.name} createOpen={createOpen} onCreateOpenChange={setCreateOpen} />
        </>
      )}
    </TeachingSubjectPage>
  );
}

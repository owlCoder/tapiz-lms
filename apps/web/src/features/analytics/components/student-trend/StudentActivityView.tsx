import { useState } from "react";
import { Book, EmptyState } from "@tapizlabs/ui";
import { useMySubjects } from "../../../subjects";
import { DetailPane } from "../../../../shared/components/ui/DetailPane";
import { ListDetail } from "../../../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { Student } from "../../../../shared/models/Student";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useStudentActivityList } from "../../hooks/useStudentActivityList";
import { StudentListPanel } from "./StudentListPanel";
import { SubjectDataFetcher } from "./SubjectDataFetcher";

/** One student's attendance across subjects: the list to pick from, then their record. */
export function StudentActivityView() {
  const { t } = useNamespace(["subjects", "analytics", "attendance"]);
  const list = useStudentActivityList();
  const [student, setStudent] = useState<Student | null>(null);
  const { data: subjects = [], isLoading } = useMySubjects();
  const chosen = subjects.find((s) => s.id === list.filters.subjectId) ?? null;
  // On a wide screen the first student is open from the start.
  const shown = student ?? list.students[0] ?? null;

  return (
    <>
      <ScreenTitle title={t("trendPage.title")} subtitle={t("trendPage.subtitle")} />
      <ListDetail
        chosen={student !== null}
        list={(
          <StudentListPanel
            list={list}
            subjects={subjects}
            selectedId={shown?.id ?? null}
            onSelect={(id) => setStudent(list.students.find((s) => s.id === id) ?? null)}
          />
        )}
        detail={shown && (
          <DetailPane
            key={shown.id}
            title={`${shown.firstName} ${shown.lastName}`}
            meta={[`${shown.smer} ${shown.indexNumber}/${shown.enrollmentYear}`, shown.email].filter(Boolean).join(" · ")}
            back={{ label: t("trendPage.back"), onBack: () => setStudent(null) }}
          >
            {isLoading ? (
              <PageLoadingState size="compact" />
            ) : subjects.length === 0 ? (
              <EmptyState size="compact" surface={false} icon={<Book size={20} />} title={t("trendPage.noSubjects")} />
            ) : (
              <div className="divide-y divide-(--tapiz-card-border) rounded-xl border border-(--tapiz-card-border)">
                {(chosen ? [chosen] : subjects).map((subject) => (
                  <SubjectDataFetcher key={subject.id} subject={subject} studentId={shown.id} />
                ))}
              </div>
            )}
          </DetailPane>
        )}
      />
    </>
  );
}

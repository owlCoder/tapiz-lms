import { useTranslation } from "react-i18next";
import { Book, EmptyState, Panel } from "@tapizlabs/ui";
import type { SubjectActivityKpi } from "@tapizlabs/sdk/faculty-manager";

export function SubjectActivityPanel({ subjects }: { subjects: SubjectActivityKpi[] }) {
  const { t } = useTranslation("admin");

  return (
    <Panel title={t("fm.kpiDashboard.subjectActivityTitle")} icon={<Book size={16} />} count={subjects.length}>
      {subjects.length === 0 ? (
        <div className="border-t border-(--tapiz-card-border)">
          <EmptyState size="compact" surface={false} icon={<Book size={20} />} title={t("fm.kpiDashboard.noSubjects")} />
        </div>
      ) : (
        <ul>
          {subjects.map((subject) => (
            <li key={subject.subjectId} className="border-t border-(--tapiz-card-border) px-4 py-3">
              <p className="text-sm font-semibold text-txt-1">{subject.subjectName}</p>
              <p className="text-xs text-txt-3">
                {t("fm.kpiDashboard.quizCount", { count: subject.activeQuizCount })} · {t("fm.kpiDashboard.postCount", { count: subject.postCount })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

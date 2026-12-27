import { AttendanceBoard } from "../../../features/analytics";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function AnalyticsPage() {
  const { t } = useNamespace("analytics");
  return (
    <TeachingSubjectPage title={t("page.title")}>
      {(subject) => <AttendanceBoard subject={subject} />}
    </TeachingSubjectPage>
  );
}

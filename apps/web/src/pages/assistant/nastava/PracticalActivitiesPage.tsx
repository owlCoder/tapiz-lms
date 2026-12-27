import { useEffect, useLayoutEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PracticalWorkspace } from "../../../features/knowledge";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";
import { setActiveSubjectId } from "../../../shared/subject-switcher/store";

export default function PracticalActivitiesPage() {
  const { t } = useNamespace("knowledge");
  // The grading queue links here with ?subjectId=&activityId=: pick the subject and open that
  // activity, then clear the address so later choices on the page are not overruled by it.
  const [searchParams, setSearchParams] = useSearchParams();
  const [linked] = useState(() => ({
    subjectId: Number(searchParams.get("subjectId")) || null,
    activityId: Number(searchParams.get("activityId")) || null,
  }));

  // Before the top bar syncs the page to its stored choice.
  useLayoutEffect(() => {
    if (linked.subjectId !== null) setActiveSubjectId(linked.subjectId);
  }, [linked]);

  useEffect(() => {
    if (linked.subjectId !== null) setSearchParams({}, { replace: true });
    // Only the address the page was opened with counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <TeachingSubjectPage title={t("tabs.practical")}>
      {(subject) => <PracticalWorkspace subjectId={subject.id} initialActivityId={linked.activityId} />}
    </TeachingSubjectPage>
  );
}

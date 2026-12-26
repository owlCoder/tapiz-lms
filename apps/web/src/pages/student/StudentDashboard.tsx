import { useSearchParams } from "react-router-dom";
import { StudentHome } from "../../features/student-home";
import { notificationTargetFocus } from "../../models/notifications/notificationTarget";
import StudentSubjectView from "./StudentSubjectView";

/**
 * `/dashboard` is the overview across subjects. With a subject, a tab or a notification target in
 * the address it is that subject's page, so links that existed before keep working.
 */
export default function StudentDashboard() {
  const [searchParams] = useSearchParams();
  const showsSubject =
    searchParams.has("subjectId") || searchParams.has("tab") || notificationTargetFocus(searchParams) !== null;
  return showsSubject ? <StudentSubjectView /> : <StudentHome />;
}

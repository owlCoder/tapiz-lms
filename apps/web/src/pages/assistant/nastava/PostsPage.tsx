import { AssistantPostList } from "../../../features/posts/components";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function PostsPage() {
  const { t } = useNamespace("subjects");

  return (
    <TeachingSubjectPage title={t("postsPage.title")}>
      {(subject) => <AssistantPostList subjectId={subject.id} subjectName={subject.name} />}
    </TeachingSubjectPage>
  );
}

import { useState, useMemo } from "react";
import { InfoBanner } from "../../../shared/components/shared/InfoBanner";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { AssistantPostList } from "../../../features/posts/components";
import { SkeletonPageHeader, SkeletonPostList } from "../../../shared/components/ui/skeleton/page-skeletons";
import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";
import * as Icon from "../../../shared/components/icons";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";

export default function PostsPage() {
  const { t } = useTranslation("subjects");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter(s => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const resolvedId = selectedId ?? defaultId;
  const selected = subjects.find(s => s.id === resolvedId) ?? null;

  return (
    <Layout wide>
      <PlanGate feature="posts">
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <div className="flex flex-col gap-3">
            <PageHeader
              title={t("postsPage.title")}
              subtitle={t("postsPage.subtitle")}
              icon={<Icon.Clipboard size={20} />}
            />
            <InfoBanner text={t("postsPage.info")} />
          </div>
        )}

        {/* Subject tabs */}
        {isLoading ? (
          <div className="flex gap-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-40" />)}
          </div>
        ) : subjects.length === 0 ? (
          <div className="py-12 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
            <Icon.Book size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("postsPage.noSubjects")}</p>
          </div>
        ) : <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} />}

        {/* Post list */}
        {isLoading ? <SkeletonPostList /> : selected && <AssistantPostList subjectId={selected.id} />}
      </div>
      </PlanGate>
    </Layout>
  );
}

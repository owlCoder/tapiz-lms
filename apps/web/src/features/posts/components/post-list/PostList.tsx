import { EmptyState, Megaphone } from "@stative/ui";
import { useTranslation } from "react-i18next";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { FileStorageNotice } from "../../../../shared/components/shared/FileStorageNotice";
import { SkeletonPostList } from "../../../../shared/components/ui/skeleton/page-skeletons";
import { PAGE_SIZE } from "./constants";
import { StudentPostCard } from "./StudentPostCard";
import { usePostListManager } from "./usePostListManager";

/** The posts of a subject as a student reads them. */
export function PostList({ subjectId }: { subjectId: number }) {
  const { t } = useTranslation("subjects");
  const manager = usePostListManager(subjectId);

  if (manager.hasInitialLoading) return <SkeletonPostList />;

  if (manager.posts.length === 0) {
    return <EmptyState size="compact" surface={false} icon={<Megaphone size={20} />} title={t("posts.emptyStudentTitle")} description={t("posts.emptyStudent")} />;
  }

  return (
    <div className={`flex flex-col gap-3 transition-opacity duration-150 ${manager.isLoading ? "opacity-60" : "opacity-100"}`}>
      <FileStorageNotice />
      {manager.posts.map((post) => (
        <StudentPostCard key={post.id} summary={post} />
      ))}

      {manager.totalPages > 1 && (
        <Pagination page={manager.page} totalPages={manager.totalPages} totalItems={manager.total} pageSize={PAGE_SIZE} onChange={manager.onPageChange} />
      )}
    </div>
  );
}

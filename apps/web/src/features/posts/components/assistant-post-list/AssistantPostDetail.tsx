import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { postService } from "@stative/sdk/posts";
import { ActionMenu, Button, Edit, Ellipsis, Eye, EyeOff, Pin, PinOff, StatusBadge, Trash } from "@stative/ui";
import { DetailPane } from "../../../../shared/components/ui/DetailPane";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useFileStorageOff } from "../../../../shared/hooks/useFileStorageOff";
import { useToast } from "../../../../shared/hooks/useToast";
import { qk } from "../../../../shared/queryKeys";
import { dateLocale, timeAgo } from "../../../../utils/date";
import { LazyPostEditor } from "../LazyPostEditor";
import { PostAttachmentList } from "../PostAttachmentList";
import { PostPollBlock } from "../PostPollBlock";
import type { AssistantPostDetailProps } from "./types";

/** The selected post as students read it, with what its author can do with it. */
export function AssistantPostDetail({ post, opening, onBack, onEdit, onDelete, onTogglePublish, onTogglePin }: AssistantPostDetailProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const storageOff = useFileStorageOff();
  const scheduled = post.publishAt && new Date(post.publishAt) > new Date() ? new Date(post.publishAt) : null;

  const { data: detail } = useQuery({
    queryKey: qk.post(post.id),
    queryFn: () => postService.get(post.id).then((response) => response.data),
  });

  const download = async (attachmentId: number) => {
    try {
      const response = await postService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("posts.downloadError")), false);
    }
  };

  return (
    <DetailPane
      title={post.title}
      back={{ label: t("exams.backToList"), onBack }}
      meta={(
        <>
          {scheduled ? (
            <StatusBadge variant="pending" label={`${t("posts.scheduled")} ${scheduled.toLocaleString(dateLocale(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`} />
          ) : (
            <StatusBadge variant={post.isPublished ? "success" : "default"} label={post.isPublished ? t("posts.published") : t("posts.draft")} />
          )}
          {post.pinnedAt && <StatusBadge variant="warning" label={t("posts.pinned")} />}
          <span>{timeAgo(post.createdAt)}</span>
        </>
      )}
      actions={(
        <>
          <Button size="sm" icon={<Edit size={14} />} loading={opening} onClick={onEdit}>{t("posts.edit")}</Button>
          <Button size="sm" variant="secondary" icon={post.isPublished ? <EyeOff size={14} /> : <Eye size={14} />} onClick={onTogglePublish}>
            {post.isPublished ? t("posts.makeDraft") : t("posts.publish")}
          </Button>
          <ActionMenu
            label={t("posts.actions")}
            icon={<Ellipsis size={16} />}
            buttonVariant="ghost"
            buttonIconOnly
            items={[
              { key: "pin", label: post.pinnedAt ? t("posts.unpin") : t("posts.pin"), icon: post.pinnedAt ? <PinOff size={14} /> : <Pin size={14} />, onSelect: onTogglePin },
              { key: "delete", label: t("posts.delete"), icon: <Trash size={14} />, danger: true, onSelect: onDelete },
            ]}
          />
        </>
      )}
    >
      {detail
        ? <LazyPostEditor key={detail.updatedAt} content={detail.content} onChange={() => {}} readOnly />
        : <p className="text-sm text-txt-2">{post.contentPreview}</p>}
      {post.poll && <div className="max-w-xl"><PostPollBlock postId={post.id} poll={post.poll} canVote={false} /></div>}
      <PostAttachmentList attachments={detail?.attachments ?? post.attachments} onDownload={(id) => void download(id)} disabled={storageOff} />
    </DetailPane>
  );
}

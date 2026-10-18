import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { postService } from "@tapizlabs/sdk/posts";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import type { PollDto } from "../../models/PollDto";

interface PostPollBlockProps {
  postId: number;
  poll: PollDto;
  /** Assistants see live results but cannot vote - only students vote. */
  canVote: boolean;
  /** Left padding matching the surrounding layout's icon-indent - `pl-9` (post feed) by default. */
  className?: string;
}

export function PostPollBlock({ postId, poll, canVote, className = "pl-9" }: PostPollBlockProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const queryClient = useQueryClient();
  const [pendingOptionId, setPendingOptionId] = useState<number | null>(null);

  const totalVotes = poll.options.reduce((sum, o) => sum + o.voteCount, 0);
  const isClosed = poll.closesAt != null && new Date(poll.closesAt) <= new Date();

  const voteMutation = useMutation({
    mutationFn: (optionId: number) => postService.votePoll(postId, optionId),
    onMutate: (optionId) => setPendingOptionId(optionId),
    onSettled: () => setPendingOptionId(null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e) => showToast(resolveApiError(e, t("posts.poll.voteError")), false),
  });

  return (
    <div
      className={`flex flex-col gap-1.5 ${className}`}
      onClick={(event) => event.stopPropagation()}
    >
      {poll.options.map((option) => {
        const pct = totalVotes > 0 ? Math.round((option.voteCount / totalVotes) * 100) : 0;
        const isMine = poll.myVote === option.id;
        const disabled = !canVote || isClosed || voteMutation.isPending;

        return (
          <button
            key={option.id}
            type="button"
            disabled={disabled}
            onClick={() => voteMutation.mutate(option.id)}
            className={`relative overflow-hidden rounded-md border px-3 py-1.5 text-left text-xs transition-colors ${
              isMine ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)" : "border-border-hi bg-ink-300"
            } ${disabled ? "cursor-default" : "cursor-pointer hover:border-border-hi"}`}
          >
            <div
              className="absolute inset-y-0 left-0 bg-(--tapiz-selected-soft)"
              style={{ width: `${pct}%` }}
            />
            <div className="relative flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-txt-2">
                {isMine && <Icon.Check size={11} className="shrink-0 text-primary-300" />}
                {option.label}
              </span>
              <span className="shrink-0 text-2xs font-semibold text-txt-4">
                {pct}% {pendingOptionId === option.id && "…"}
              </span>
            </div>
          </button>
        );
      })}

      <p className="text-2xs text-txt-4">
        {t("posts.poll.voteCount", { count: totalVotes })}
        {isClosed && ` · ${t("posts.poll.closed")}`}
      </p>
    </div>
  );
}

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check } from "@tapizlabs/ui";
import { postService } from "@tapizlabs/sdk/posts";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import type { PollDto } from "../models/PollDto";

interface PostPollBlockProps {
  postId: number;
  poll: PollDto;
  /** Assistants see live results but cannot vote - only students vote. */
  canVote: boolean;
  className?: string;
}

export function PostPollBlock({ postId, poll, canVote, className = "" }: PostPollBlockProps) {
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
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {poll.options.map((option) => {
        const pct = totalVotes > 0 ? Math.round((option.voteCount / totalVotes) * 100) : 0;
        const isMine = poll.myVote === option.id;
        const disabled = !canVote || isClosed || voteMutation.isPending;

        return (
          <button
            key={option.id}
            type="button"
            disabled={disabled}
            aria-pressed={canVote ? isMine : undefined}
            onClick={() => voteMutation.mutate(option.id)}
            className={`relative min-h-11 overflow-hidden rounded-[10px] border px-3 py-2 text-left text-sm sm:min-h-9 ${isMine ? "border-(--tapiz-selected)" : "border-border"} ${disabled ? "cursor-default" : "cursor-pointer hover:border-border-hi"}`}
          >
            <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-ink-300" style={{ width: `${pct}%` }} />
            <span className="relative flex items-center justify-between gap-2">
              <span className={`flex min-w-0 items-center gap-1.5 text-txt-1 ${isMine ? "font-semibold" : ""}`}>
                {isMine && <Check size={13} className="shrink-0" />}
                {option.label}
              </span>
              <span className="shrink-0 font-mono text-xs text-txt-3">{pct}% {pendingOptionId === option.id && "…"}</span>
            </span>
          </button>
        );
      })}

      <p className="text-xs text-txt-3">
        {t("posts.poll.voteCount", { count: totalVotes })}
        {isClosed && ` · ${t("posts.poll.closed")}`}
      </p>
    </div>
  );
}

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TimetableChangeRequestDto } from "@tapizlabs/sdk/timetable";
import { useApproveChangeRequest, usePendingChangeRequests, useRejectChangeRequest } from "../hooks/useTimetable";
import { useToast } from "../../../shared/hooks/useToast";
import { Button, ConfirmDialog, EmptyState, Skeleton, StatusBadge, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

export function ChangeRequestApprovalsPanel() {
  const { t } = useTranslation("timetable");
  const { showToast } = useToast();

  const { data: pending = [], isLoading } = usePendingChangeRequests();

  const { mutate: approve, isPending: approving } = useApproveChangeRequest();
  const { mutate: reject, isPending: rejecting } = useRejectChangeRequest();
  const [rejectTarget, setRejectTarget] = useState<TimetableChangeRequestDto | null>(null);
  // Without this, the single mutation's `isPending` spins every row's button at once.
  const [approvingId, setApprovingId] = useState<number | null>(null);

  const handleApprove = (request: TimetableChangeRequestDto) => {
    setApprovingId(request.id);
    approve(
      { requestId: request.id },
      {
        onSuccess: () => showToast(t("approval.approveSuccess"), true),
        onError: () => showToast(t("approval.approveError"), false),
        onSettled: () => setApprovingId(null),
      },
    );
  };

  const handleRejectConfirm = () => {
    if (!rejectTarget) return;
    reject({ requestId: rejectTarget.id }, {
      onSuccess: () => { showToast(t("approval.rejectSuccess"), true); setRejectTarget(null); },
      onError: () => { showToast(t("approval.rejectError"), false); setRejectTarget(null); },
    });
  };

  return (
    <div className="space-y-3">
      <Surface padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-txt-2">
          <Icon.ClipboardCheck size={14} className="text-primary-300" />
          {t("approval.title")}
        </div>
        <span className="rounded-full bg-primary-300/8 px-2 py-0.5 text-xs font-semibold text-primary-300">{pending.length}</span>
      </Surface>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      )}

      {!isLoading && pending.length === 0 && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState icon={<Icon.ClipboardCheck size={22} />} message={t("approval.empty")} />
        </Surface>
      )}

      <div className="space-y-2">
        {pending.map((request) => (
          <Surface key={request.id} padding="sm" className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-txt-1">{t(`changeType.${request.changeType}`)}</span>
                <StatusBadge label={t("approval.statusPending")} variant="pending" />
              </div>
              {request.reason && <p className="text-xs text-txt-4">{request.reason}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="xs"
                icon={<Icon.Check size={13} />}
                loading={approving && approvingId === request.id}
                onClick={() => handleApprove(request)}
              >
                {t("approval.approve")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                icon={<Icon.X size={13} />}
                onClick={() => setRejectTarget(request)}
              >
                {t("approval.reject")}
              </Button>
            </div>
          </Surface>
        ))}
      </div>

      {rejectTarget && (
        <ConfirmDialog
          title={t("approval.rejectTitle")}
          description={t("approval.rejectDescription")}
          confirmLabel={t("approval.reject")}
          danger
          icon={<Icon.X size={16} />}
          loading={rejecting}
          onConfirm={handleRejectConfirm}
          onCancel={() => setRejectTarget(null)}
        />
      )}
    </div>
  );
}

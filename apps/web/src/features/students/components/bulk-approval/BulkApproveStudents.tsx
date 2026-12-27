import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog, UserCheck } from "@tapizlabs/ui";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useApproveStudents } from "../../hooks/useStudentQueries";
import type { PendingSelection } from "../../hooks/usePendingSelection";
import { BulkApprovalBar } from "./BulkApprovalBar";

interface PendingStudentName {
  id: number;
  firstName: string;
  lastName: string;
}

interface Props {
  students: PendingStudentName[];
  selection: PendingSelection;
}

const NAMES_SHOWN = 5;

/** Bulk approval for the pending list: selection bar, explicit confirmation, exact ids only. */
export function BulkApproveStudents({ students, selection }: Props) {
  const { t } = useTranslation("common");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const approve = useApproveStudents();
  const [confirming, setConfirming] = useState(false);
  // Freeze the ids at the moment of confirmation so the request carries exactly what was shown.
  const [pendingIds, setPendingIds] = useState<number[]>([]);
  const chosen = students.filter((s) => pendingIds.includes(s.id));
  const names = chosen.slice(0, NAMES_SHOWN).map((s) => `${s.firstName} ${s.lastName}`).join(", ");
  const more = chosen.length - NAMES_SHOWN;

  const submit = () => {
    approve.mutate(pendingIds, {
      onSuccess: (data) => {
        showToast(t("bulkApproval.success", { count: data.approved.length }), true);
        selection.clear();
        setConfirming(false);
      },
      onError: (error) => {
        showToast(resolveApiError(error, t("bulkApproval.error")), false);
        setConfirming(false);
      },
    });
  };

  return (
    <>
      <BulkApprovalBar
        selectedCount={selection.selectedIds.length}
        loading={approve.isPending}
        allSelected={selection.allSelected}
        onSelectAll={selection.toggleAll}
        onClear={selection.clear}
        onApprove={() => { setPendingIds(selection.selectedIds); setConfirming(true); }}
      />
      {confirming && (
        <ConfirmDialog
          title={t("bulkApproval.confirmTitle", { count: pendingIds.length })}
          description={more > 0 ? t("bulkApproval.confirmDescMore", { names, count: more }) : t("bulkApproval.confirmDesc", { names })}
          confirmLabel={t("bulkApproval.approve", { count: pendingIds.length })}
          cancelLabel={t("common.cancel")}
          danger={false}
          icon={<UserCheck size={16} />}
          loading={approve.isPending}
          onConfirm={submit}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}

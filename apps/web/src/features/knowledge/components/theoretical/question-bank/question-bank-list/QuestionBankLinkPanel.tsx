import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { useMySubjects } from "../../../../../subjects/hooks/useSubjectQueries";
import { qk } from "../../../../../../shared/queryKeys";
import { useToast } from "../../../../../../shared/hooks/useToast";
import { Button, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { TableEmptyState } from "../../../../../../shared/components/shared/TableEmptyState";

interface Props {
  subjectId: number;
}

/** Third card next to "Nova banka pitanja" / "Uvoz banke pitanja" - links an existing bank
 * from another of the assistant's own subjects into this one (same entity, no copy). */
export function QuestionBankLinkPanel({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [sourceSubjectId, setSourceSubjectId] = useState<number | null>(null);

  const { data: mySubjects = [] } = useMySubjects();
  const otherSubjects = mySubjects.filter((subject) => subject.id !== subjectId);

  const { data: sourceBankPage, isLoading: loadingBanks } = useQuery({
    queryKey: sourceSubjectId ? [...qk.questionBanks(sourceSubjectId), "link-source"] : ["knowledge", "banks", "link-source", "none"],
    queryFn: () => bankService.list(sourceSubjectId!, 1, 100).then((response) => response.data),
    enabled: sourceSubjectId !== null,
  });
  const sourceBanks = (sourceBankPage?.data ?? []).filter((bank) => bank.subject_id === sourceSubjectId);

  const linkMutation = useMutation({
    mutationFn: (bankId: number) => bankService.linkSubject(bankId, subjectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      showToast(t("banks.link.success"), true);
      closePanel();
    },
    onError: () => showToast(t("banks.link.error"), false),
  });

  const closePanel = () => {
    setOpen(false);
    setSourceSubjectId(null);
  };

  return (
    <div className="rounded-lg flex h-full flex-col gap-4 border border-border bg-ink-200 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-300/8 ring-1 ring-inset ring-primary-300/15">
          <Icon.Link2 size={16} className="text-primary-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-txt-1">{t("banks.link.panelTitle")}</p>
          <p className="text-xs text-txt-4">{t("banks.link.panelHint")}</p>
        </div>
      </div>

      <div className="mt-auto">
        <Button
          variant="secondary"
          className="w-full justify-center"
          size="sm"
          icon={<Icon.Link2 size={14} />}
          onClick={() => setOpen(true)}
          disabled={otherSubjects.length === 0}
        >
          {t("banks.link.openButton")}
        </Button>
      </div>

      <SidePanel
        isOpen={open}
        onClose={closePanel}
        title={t("banks.link.panelTitle")}
        icon={<Icon.Link2 size={18} className="text-primary-300" />}
        closeLabel={t("banks.cancel")}
      >
        <div className="space-y-4">
          {sourceSubjectId === null ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-txt-4">{t("banks.link.pickSubject")}</p>
              {otherSubjects.map((subject) => (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => setSourceSubjectId(subject.id)}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border bg-ink-200 px-3 py-3 text-left transition-colors hover:border-primary-300/30 hover:bg-primary-300/8"
                >
                  <span className="min-w-0 truncate text-sm font-semibold text-txt-1">{subject.name}</span>
                  <span className="shrink-0 text-xs text-txt-4">{subject.academicYear}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setSourceSubjectId(null)}
                className="mb-1 flex items-center gap-1 text-xs font-semibold text-primary-300"
              >
                <Icon.ArrowLeft size={12} />
                {t("banks.link.backToSubjects")}
              </button>

              {loadingBanks ? (
                <p className="px-1 py-4 text-sm text-txt-4">{t("banks.link.loadingBanks")}</p>
              ) : sourceBanks.length === 0 ? (
                <TableEmptyState size="compact" glyph="knowledge" message={t("banks.link.noBanks")} />
              ) : (
                sourceBanks.map((bank) => (
                  <div
                    key={bank.id}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border/60 bg-ink-200 px-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-txt-1">{bank.name}</p>
                      <p className="text-xs text-txt-4">{t("banks.questions_other", { count: bank.questionCount })}</p>
                    </div>
                    <Button
                      size="sm"
                      icon={<Icon.Link2 size={13} />}
                      className="shrink-0 whitespace-nowrap"
                      loading={linkMutation.isPending && linkMutation.variables === bank.id}
                      onClick={() => linkMutation.mutate(bank.id)}
                    >
                      {t("banks.link.linkButton")}
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </SidePanel>
    </div>
  );
}

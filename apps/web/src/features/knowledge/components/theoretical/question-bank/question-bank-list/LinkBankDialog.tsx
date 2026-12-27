import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { ArrowLeft, BaseModal, BookOpen, Button, ChevronRight, EmptyState, Link2 } from "@tapizlabs/ui";
import { useMySubjects } from "../../../../../subjects/hooks/useSubjectQueries";
import { PageLoadingState } from "../../../../../../shared/components/ui/skeleton/PageLoadingState";
import { useToast } from "../../../../../../shared/hooks/useToast";
import { qk } from "../../../../../../shared/queryKeys";

/** Links a bank of another of the teacher's subjects into this one (the same bank, not a copy). */
export function LinkBankDialog({ subjectId, onClose }: { subjectId: number; onClose: () => void }) {
  const { t } = useTranslation("knowledge");
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [sourceSubjectId, setSourceSubjectId] = useState<number | null>(null);

  const { data: mySubjects = [] } = useMySubjects();
  const otherSubjects = mySubjects.filter((subject) => subject.id !== subjectId);

  const { data: sourceBankPage, isLoading } = useQuery({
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
      onClose();
    },
    onError: () => showToast(t("banks.link.error"), false),
  });

  return (
    <BaseModal isOpen onClose={onClose} size="md" icon={<Link2 size={18} />} title={t("banks.link.panelTitle")} subtitle={t("banks.link.panelHint")}>
      <div className="space-y-3 text-left">
        {sourceSubjectId === null ? (
          otherSubjects.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<BookOpen />} title={t("banks.link.noSubjects")} />
          ) : (
            <>
              <p className="text-xs font-semibold text-txt-3">{t("banks.link.pickSubject")}</p>
              <ul className="overflow-hidden rounded-xl border border-border">
                {otherSubjects.map((subject) => (
                  <li key={subject.id} className="border-t border-border first:border-t-0">
                    <button type="button" onClick={() => setSourceSubjectId(subject.id)} className="flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left hover:bg-(--tapiz-bg-soft)">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{subject.name}</span>
                      <span className="shrink-0 text-xs text-txt-4">{subject.academicYear}</span>
                      <ChevronRight size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )
        ) : (
          <>
            <Button variant="ghost" size="sm" icon={<ArrowLeft size={15} />} onClick={() => setSourceSubjectId(null)}>
              {t("banks.link.backToSubjects")}
            </Button>
            {isLoading ? (
              <PageLoadingState />
            ) : sourceBanks.length === 0 ? (
              <EmptyState size="compact" surface={false} icon={<BookOpen />} title={t("banks.link.noBanks")} />
            ) : (
              <ul className="overflow-hidden rounded-xl border border-border">
                {sourceBanks.map((bank) => (
                  <li key={bank.id} className="flex items-center gap-3 border-t border-border px-3 py-2.5 first:border-t-0">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-txt-1">{bank.name}</p>
                      <p className="text-xs text-txt-4">{t("banks.questions_other", { count: bank.questionCount })}</p>
                    </div>
                    <Button size="sm" icon={<Link2 size={15} />} loading={linkMutation.isPending && linkMutation.variables === bank.id} onClick={() => linkMutation.mutate(bank.id)}>
                      {t("banks.link.linkButton")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </BaseModal>
  );
}

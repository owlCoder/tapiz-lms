import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { bankService } from "../../services/knowledgeService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import * as Icon from "../../../../shared/components/icons";
import { QuestionBankDetail } from "./QuestionBankDetail";

interface Props {
  subjectId: number;
}

export function QuestionBankList({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [openWithForm, setOpenWithForm] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const { data: banks = [], isLoading } = useQuery({
    queryKey: qk.questionBanks(subjectId),
    queryFn: () => bankService.list(subjectId).then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => bankService.create(subjectId, newName.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      setShowCreate(false);
      setNewName("");
    },
  });

  if (isLoading) return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-28" />
      </div>
      {[0, 1, 2].map(i => (
        <div key={i} className="flex items-center justify-between px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="flex gap-1.5"><Skeleton className="h-6 w-6" /><Skeleton className="h-6 w-6" /></div>
        </div>
      ))}
    </div>
  );

  if (selectedBankId) {
    const bank = banks.find(b => b.id === selectedBankId);
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" icon={<Icon.ChevronLeft size={13} />} onClick={() => setSelectedBankId(null)}>
          {t("banks.allBanks")}
        </Button>
        {bank && <QuestionBankDetail bankId={selectedBankId} bankName={bank.name} subjectId={subjectId} autoOpenForm={openWithForm} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-2)" }}>
          {t("banks.title", { count: banks.length })}
        </h3>
        {!showCreate && (
          <Button icon={<Icon.Plus size={15} />} onClick={() => setShowCreate(true)}>
            {t("banks.new")}
          </Button>
        )}
      </div>

      {showCreate && (
        <div
          className="p-4 space-y-3 animate-fade-in-up"
          style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" }}
        >
          <div className="flex items-center gap-3 mb-1">
            <div
              className="flex items-center justify-center w-8 h-8 shrink-0"
              style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
            >
              <Icon.Book size={14} style={{ color: "var(--color-primary-300)" }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{t("banks.formTitle")}</p>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "var(--color-txt-3)" }}>{t("banks.nameLabel")}</label>
            <input
              autoFocus
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="w-full px-3 py-2 text-sm outline-none"
              style={{
                background: "var(--color-ink-400)",
                border: "1px solid var(--color-border-hi)",
                color: "var(--color-txt-1)",
              }}
              placeholder={t("banks.namePlaceholder")}
              onKeyDown={e => e.key === "Enter" && newName.trim() && createMutation.mutate()}
            />
          </div>
          <div className="flex items-center gap-2 pt-1" style={{ borderTop: "1px solid var(--color-border)" }}>
            <Button
              icon={<Icon.Check size={13} />}
              size="sm"
              disabled={!newName.trim()}
              loading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {t("banks.create")}
            </Button>
            <Button variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={() => { setShowCreate(false); setNewName(""); }}>
              {t("banks.cancel")}
            </Button>
          </div>
        </div>
      )}

      {banks.length === 0 && !showCreate ? (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.Book size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("banks.empty")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {banks.map(bank => (
            <div
              key={bank.id}
              className="flex items-center gap-3 px-4 py-3"
              style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
            >
              {/* Decorative icon */}
              <div
                className="flex items-center justify-center w-9 h-9 shrink-0"
                style={{ background: "rgba(94,231,255,0.06)", border: "1px solid rgba(94,231,255,0.12)" }}
              >
                <Icon.Book size={15} style={{ color: "var(--color-primary-300)" }} />
              </div>

              <button
                className="flex-1 text-left min-w-0"
                onClick={() => { setOpenWithForm(false); setSelectedBankId(bank.id); }}
              >
                <p className="text-sm font-semibold truncate" style={{ color: "var(--color-txt-1)" }}>{bank.name}</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>
                  {t("banks.questions_other", { count: bank.questionCount })}
                </p>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="xs"
                  variant="ghost"
                  icon={<Icon.Plus size={12} />}
                  onClick={() => { setOpenWithForm(true); setSelectedBankId(bank.id); }}
                >
                  {t("banks.newQuestion")}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}

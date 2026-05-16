import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../hooks/queryKeys";
import { bankService } from "../../../services/knowledgeService";
import { Button } from "../../ui/forms/Button";
import { Skeleton } from "../../ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../ui/modals/ConfirmDialog";
import * as Icon from "../../icons";
import { QuestionBankDetail } from "./QuestionBankDetail";
import type { QuestionBankSummaryDto } from "../../../models/knowledge/QuestionBank";

interface Props {
  subjectId: number;
}

export function QuestionBankList({ subjectId }: Props) {
  const qc = useQueryClient();
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [openWithForm, setOpenWithForm] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<QuestionBankSummaryDto | null>(null);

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

  const deleteMutation = useMutation({
    mutationFn: (bankId: number) => bankService.delete(bankId),
    onSuccess: (_, bankId) => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      if (selectedBankId === bankId) setSelectedBankId(null);
      setConfirmDelete(null);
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
      <div>
        <button
          onClick={() => setSelectedBankId(null)}
          className="flex items-center gap-1.5 text-sm mb-4"
          style={{ color: "var(--color-txt-3)" }}
        >
          <Icon.ChevronLeft size={14} />
          Sve banke
        </button>
        {bank && <QuestionBankDetail bankId={selectedBankId} bankName={bank.name} subjectId={subjectId} autoOpenForm={openWithForm} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-2)" }}>
          Banke pitanja ({banks.length})
        </h3>
        {!showCreate && (
          <Button icon={<Icon.Plus size={15} />} onClick={() => setShowCreate(true)}>
            Nova banka
          </Button>
        )}
      </div>

      {showCreate && (
        <div
          className="p-4 space-y-3"
          style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" }}
        >
          <div className="flex items-center gap-3 mb-1">
            <div
              className="flex items-center justify-center w-8 h-8 shrink-0"
              style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
            >
              <Icon.Book size={14} style={{ color: "var(--color-primary-300)" }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>Nova banka pitanja</p>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "var(--color-txt-3)" }}>Naziv</label>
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
              placeholder="npr. Banka pitanja za kol. 1"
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
              Kreiraj banku
            </Button>
            <Button variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={() => { setShowCreate(false); setNewName(""); }}>
              Odustani
            </Button>
          </div>
        </div>
      )}

      {banks.length === 0 && !showCreate ? (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.Book size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nema banki pitanja.</p>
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
                  {bank.questionCount} {bank.questionCount === 1 ? "pitanje" : "pitanja"}
                </p>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="xs"
                  variant="ghost"
                  icon={<Icon.Plus size={12} />}
                  onClick={() => { setOpenWithForm(true); setSelectedBankId(bank.id); }}
                >
                  Dodaj pitanje
                </Button>
                <Button
                  size="xs"
                  variant="outline-danger"
                  icon={<Icon.Trash size={12} />}
                  onClick={() => setConfirmDelete(bank)}
                  title="Obriši"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Obrisati banku pitanja?"
          description={`"${confirmDelete.name}" i sva pitanja u njoj biće trajno obrisani.`}
          confirmLabel="Obriši"
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

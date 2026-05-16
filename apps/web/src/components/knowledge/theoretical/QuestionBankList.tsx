import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../hooks/queryKeys";
import { bankService } from "../../../services/knowledgeService";
import { Button } from "../../ui/forms/Button";
import { BaseModal } from "../../ui/modals/BaseModal";
import { Spinner } from "../../ui/feedback/Spinner";
import * as Icon from "../../icons";
import { QuestionBankDetail } from "./QuestionBankDetail";

interface Props {
  subjectId: number;
}

export function QuestionBankList({ subjectId }: Props) {
  const qc = useQueryClient();
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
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

  const deleteMutation = useMutation({
    mutationFn: (bankId: number) => bankService.delete(bankId),
    onSuccess: (_, bankId) => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      if (selectedBankId === bankId) setSelectedBankId(null);
    },
  });

  if (isLoading) return <div className="py-8 flex justify-center"><Spinner /></div>;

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
        {bank && <QuestionBankDetail bankId={selectedBankId} bankName={bank.name} subjectId={subjectId} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-2)" }}>
          Banke pitanja ({banks.length})
        </h3>
        <Button icon={<Icon.Plus size={15} />} onClick={() => setShowCreate(true)}>
          Nova banka
        </Button>
      </div>

      {banks.length === 0 ? (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.Book size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nema banki pitanja.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {banks.map(bank => (
            <div
              key={bank.id}
              className="flex items-center justify-between px-4 py-3"
              style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
            >
              <button
                className="flex-1 text-left"
                onClick={() => setSelectedBankId(bank.id)}
              >
                <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{bank.name}</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>
                  {bank.questionCount} {bank.questionCount === 1 ? "pitanje" : "pitanja"}
                </p>
              </button>
              <div className="flex items-center gap-2">
                <Button
                  size="xs"
                  variant="ghost"
                  icon={<Icon.ChevronRight size={13} />}
                  onClick={() => setSelectedBankId(bank.id)}
                  title="Otvori"
                />
                <Button
                  size="xs"
                  variant="outline-danger"
                  icon={<Icon.Trash size={13} />}
                  loading={deleteMutation.isPending}
                  onClick={() => {
                    if (confirm(`Obrisati banku "${bank.name}" i sva pitanja?`)) {
                      deleteMutation.mutate(bank.id);
                    }
                  }}
                  title="Obriši"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <BaseModal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Nova banka pitanja" xShown>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: "var(--color-txt-3)" }}>Naziv</label>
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
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowCreate(false)}>Otkaži</Button>
            <Button
              disabled={!newName.trim()}
              loading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Kreiraj
            </Button>
          </div>
        </div>
      </BaseModal>
    </div>
  );
}

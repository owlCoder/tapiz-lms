import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../hooks/queryKeys";
import { quizService, bankService } from "../../../services/knowledgeService";
import { Button } from "../../ui/forms/Button";
import { Spinner } from "../../ui/feedback/Spinner";
import * as Icon from "../../icons";
import type { QuizSummaryDto } from "../../../models/knowledge/Quiz";
import type { QuestionBankSummaryDto } from "../../../models/knowledge/QuestionBank";
import { QuizResults } from "./QuizResults";

interface Props {
  subjectId: number;
}

const STATUS_COLORS = {
  draft: "var(--color-txt-4)",
  open:  "var(--color-good)",
  closed: "var(--color-warn)",
};

const STATUS_LABELS = {
  draft: "Nacrt",
  open:  "Otvoren",
  closed: "Zatvoren",
};

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function QuizList({ subjectId }: Props) {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [viewResultsId, setViewResultsId] = useState<number | null>(null);

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: qk.quizzes(subjectId),
    queryFn: () => quizService.list(subjectId).then(r => r.data),
  });

  const { data: banks = [] } = useQuery({
    queryKey: qk.questionBanks(subjectId),
    queryFn: () => bankService.list(subjectId).then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => quizService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.quizzes(subjectId) }),
  });

  if (isLoading) return <div className="py-8 flex justify-center"><Spinner /></div>;

  if (viewResultsId) {
    const quiz = quizzes.find(q => q.id === viewResultsId);
    return (
      <div>
        <button
          onClick={() => setViewResultsId(null)}
          className="flex items-center gap-1.5 text-sm mb-4"
          style={{ color: "var(--color-txt-3)" }}
        >
          <Icon.ChevronLeft size={14} />
          Svi kvizovi
        </button>
        {quiz && <QuizResults quizId={viewResultsId} quizTitle={quiz.title} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-2)" }}>
          Kvizovi ({quizzes.length})
        </h3>
        {!showCreate && (
          <Button icon={<Icon.Plus size={15} />} onClick={() => setShowCreate(true)}>
            Novi kviz
          </Button>
        )}
      </div>

      {showCreate && (
        <CreateQuizInlineForm
          subjectId={subjectId}
          banks={banks}
          onCreated={() => {
            qc.invalidateQueries({ queryKey: qk.quizzes(subjectId) });
            setShowCreate(false);
          }}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {quizzes.length === 0 && !showCreate ? (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.CheckSquare size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nema kvizova za ovaj predmet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {quizzes.map(quiz => (
            <QuizRow
              key={quiz.id}
              quiz={quiz}
              onViewResults={() => setViewResultsId(quiz.id)}
              onDelete={() => {
                if (confirm(`Obrisati kviz "${quiz.title}"?`)) deleteMutation.mutate(quiz.id);
              }}
              deleteLoading={deleteMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function QuizRow({ quiz, onViewResults, onDelete, deleteLoading }: {
  quiz: QuizSummaryDto;
  onViewResults: () => void;
  onDelete: () => void;
  deleteLoading: boolean;
}) {
  return (
    <div
      className="px-4 py-3"
      style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{quiz.title}</p>
            <span
              className="text-[10px] font-mono px-1.5 py-0.5"
              style={{
                color: STATUS_COLORS[quiz.status],
                border: `1px solid ${STATUS_COLORS[quiz.status]}`,
                background: `${STATUS_COLORS[quiz.status]}14`,
              }}
            >
              {STATUS_LABELS[quiz.status]}
            </span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs" style={{ color: "var(--color-txt-4)" }}>
            <span>{quiz.questionCount} pitanja</span>
            <span>maks. {quiz.maxAttempts} pokušaja</span>
            {quiz.durationMinutes && <span>{quiz.durationMinutes} min</span>}
            <span>Od: {formatDate(quiz.opensAt)}</span>
            <span>Do: {formatDate(quiz.closesAt)}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            size="xs"
            variant="info"
            icon={<Icon.BarChart size={12} />}
            onClick={onViewResults}
            title="Rezultati"
          />
          <Button
            size="xs"
            variant="outline-danger"
            icon={<Icon.Trash size={12} />}
            loading={deleteLoading}
            onClick={onDelete}
            title="Obriši"
          />
        </div>
      </div>
    </div>
  );
}

function CreateQuizInlineForm({
  subjectId, banks, onCreated, onCancel,
}: {
  subjectId: number;
  banks: QuestionBankSummaryDto[];
  onCreated: () => void;
  onCancel: () => void;
}) {
  const [selectedBankId, setSelectedBankId] = useState<number | null>(banks[0]?.id ?? null);
  const [form, setForm] = useState({
    title: "",
    opensAt: "",
    closesAt: "",
    durationMinutes: "",
    maxAttempts: "1",
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsAfter: "submission" as "submission" | "closing",
    selectedQuestionIds: [] as number[],
    randomCount: "",
  });

  const { data: bankDetail } = useQuery({
    queryKey: qk.questionBank(selectedBankId ?? 0),
    queryFn: () => bankService.get(selectedBankId!).then(r => r.data),
    enabled: !!selectedBankId,
  });

  const createMutation = useMutation({
    mutationFn: () => quizService.create(subjectId, {
      title: form.title,
      questionIds: form.selectedQuestionIds,
      opensAt: form.opensAt || undefined,
      closesAt: form.closesAt || undefined,
      durationMinutes: form.durationMinutes ? parseInt(form.durationMinutes) : undefined,
      maxAttempts: parseInt(form.maxAttempts),
      shuffleQuestions: form.shuffleQuestions,
      shuffleOptions: form.shuffleOptions,
      showResultsAfter: form.showResultsAfter,
    }),
    onSuccess: onCreated,
  });

  const allQuestionsInBank = bankDetail?.questions ?? [];

  const toggleQuestion = (id: number) => {
    setForm(f => ({
      ...f,
      selectedQuestionIds: f.selectedQuestionIds.includes(id)
        ? f.selectedQuestionIds.filter(q => q !== id)
        : [...f.selectedQuestionIds, id],
    }));
  };

  const selectRandom = () => {
    const n = parseInt(form.randomCount);
    if (!n || n <= 0 || !allQuestionsInBank.length) return;
    const shuffled = [...allQuestionsInBank].sort(() => Math.random() - 0.5);
    setForm(f => ({ ...f, selectedQuestionIds: shuffled.slice(0, n).map(q => q.id) }));
  };

  const canSubmit = form.title.trim() && form.selectedQuestionIds.length > 0;

  const inputStyle = { background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" };
  const labelStyle = { color: "var(--color-txt-3)" };

  return (
    <div
      className="p-4 space-y-4"
      style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" }}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex items-center justify-center w-8 h-8 shrink-0"
          style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
        >
          <Icon.CheckSquare size={14} style={{ color: "var(--color-primary-300)" }} />
        </div>
        <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>Novi kviz</p>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>Naziv kviza</label>
        <input
          value={form.title}
          onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          className="w-full px-3 py-2 text-sm outline-none"
          style={inputStyle}
          placeholder="Kolokvijum 1 — teorijski deo"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>Otvara se</label>
          <input type="datetime-local" value={form.opensAt} onChange={e => setForm(f => ({ ...f, opensAt: e.target.value }))}
            className="w-full px-3 py-2 text-sm outline-none" style={inputStyle} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>Zatvara se</label>
          <input type="datetime-local" value={form.closesAt} onChange={e => setForm(f => ({ ...f, closesAt: e.target.value }))}
            className="w-full px-3 py-2 text-sm outline-none" style={inputStyle} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>Trajanje (min, opciono)</label>
          <input type="number" min={1} value={form.durationMinutes}
            onChange={e => setForm(f => ({ ...f, durationMinutes: e.target.value }))}
            className="w-full px-3 py-2 text-sm outline-none" style={inputStyle} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>Maks. pokušaja</label>
          <input type="number" min={1} value={form.maxAttempts}
            onChange={e => setForm(f => ({ ...f, maxAttempts: e.target.value }))}
            className="w-full px-3 py-2 text-sm outline-none" style={inputStyle} />
        </div>
      </div>

      <div className="flex gap-4">
        <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: "var(--color-txt-2)" }}>
          <input type="checkbox" checked={form.shuffleQuestions}
            onChange={e => setForm(f => ({ ...f, shuffleQuestions: e.target.checked }))} />
          Meša pitanja
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: "var(--color-txt-2)" }}>
          <input type="checkbox" checked={form.shuffleOptions}
            onChange={e => setForm(f => ({ ...f, shuffleOptions: e.target.checked }))} />
          Meša opcije
        </label>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>Rezultati vidljivi</label>
        <div className="flex gap-2">
          {(["submission", "closing"] as const).map(v => (
            <button
              key={v}
              type="button"
              onClick={() => setForm(f => ({ ...f, showResultsAfter: v }))}
              className="px-3 py-1.5 text-xs"
              style={{
                background: form.showResultsAfter === v ? "rgba(94,231,255,0.1)" : "var(--color-ink-400)",
                border: `1px solid ${form.showResultsAfter === v ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                color: form.showResultsAfter === v ? "var(--color-primary-300)" : "var(--color-txt-3)",
              }}
            >
              {v === "submission" ? "Odmah po predaji" : "Kad se kviz zatvori"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={labelStyle}>Pitanja iz banke</label>

        {banks.length > 1 && (
          <div className="flex gap-2 flex-wrap mb-3">
            {banks.map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBankId(b.id)}
                className="px-2 py-1 text-xs"
                style={{
                  background: selectedBankId === b.id ? "rgba(94,231,255,0.1)" : "var(--color-ink-400)",
                  border: `1px solid ${selectedBankId === b.id ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                  color: selectedBankId === b.id ? "var(--color-primary-300)" : "var(--color-txt-3)",
                }}
              >
                {b.name}
              </button>
            ))}
          </div>
        )}

        {banks.length === 0 && (
          <p className="text-xs py-3 text-center" style={{ color: "var(--color-txt-4)", border: "1px dashed var(--color-border-hi)" }}>
            Nema banki pitanja. Najpre kreirajte banku pitanja.
          </p>
        )}

        {allQuestionsInBank.length > 0 && (
          <div className="flex gap-2 items-center mb-2">
            <input
              type="number"
              min={1}
              max={allQuestionsInBank.length}
              value={form.randomCount}
              onChange={e => setForm(f => ({ ...f, randomCount: e.target.value }))}
              placeholder="N"
              className="w-16 px-2 py-1 text-xs outline-none"
              style={inputStyle}
            />
            <Button size="xs" variant="ghost" onClick={selectRandom}>Random izvlačenje</Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => setForm(f => ({ ...f, selectedQuestionIds: allQuestionsInBank.map(q => q.id) }))}
            >
              Izaberi sve
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => setForm(f => ({ ...f, selectedQuestionIds: [] }))}
            >
              Poništi
            </Button>
          </div>
        )}

        {allQuestionsInBank.length > 0 && (
          <>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {allQuestionsInBank.map(q => {
                const selected = form.selectedQuestionIds.includes(q.id);
                return (
                  <label
                    key={q.id}
                    className="flex items-start gap-2 px-3 py-2 cursor-pointer"
                    style={{
                      background: selected ? "rgba(94,231,255,0.06)" : "var(--color-ink-400)",
                      border: `1px solid ${selected ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleQuestion(q.id)}
                      className="mt-0.5"
                    />
                    <span className="text-xs" style={{ color: "var(--color-txt-2)" }}>
                      {q.text.length > 80 ? q.text.slice(0, 80) + "…" : q.text}
                      <span className="ml-1" style={{ color: "var(--color-txt-4)" }}>({q.points} bod.)</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="text-xs mt-1" style={{ color: "var(--color-txt-4)" }}>
              {form.selectedQuestionIds.length} / {allQuestionsInBank.length} pitanja izabrana
            </p>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 pt-1" style={{ borderTop: "1px solid var(--color-border)" }}>
        <Button
          size="sm"
          icon={<Icon.Check size={13} />}
          disabled={!canSubmit}
          loading={createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          Kreiraj kviz
        </Button>
        <Button variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={onCancel} disabled={createMutation.isPending}>
          Odustani
        </Button>
      </div>
    </div>
  );
}

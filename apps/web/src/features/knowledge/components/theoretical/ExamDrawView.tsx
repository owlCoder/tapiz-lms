import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../shared/queryKeys";
import { bankService } from "../../services/knowledgeService";
import type { QuestionDrawDto, QuestionTagDto } from "../../models/QuestionBank";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import * as Icon from "../../../../shared/components/icons";

interface Props {
  subjectId: number;
}

export function ExamDrawView({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [count, setCount]                   = useState(1);
  const [drawKey, setDrawKey]               = useState(0);
  const [drawn, setDrawn]                   = useState<QuestionDrawDto[] | null>(null);
  const [loading, setLoading]               = useState(false);
  const [error, setError]                   = useState<string | null>(null);
  const [showTagDistrib, setShowTagDistrib] = useState(false);
  const [tagDistribution, setTagDistribution] = useState<Record<number, string>>({});

  const { data: banks = [], isLoading: banksLoading } = useQuery({
    queryKey: qk.questionBanks(subjectId),
    queryFn:  () => bankService.list(subjectId).then(r => r.data),
  });

  const activeBankId    = selectedBankId ?? banks[0]?.id ?? null;
  const activeBank      = banks.find(b => b.id === activeBankId);
  const maxCount        = activeBank?.questionCount ?? 1;

  const { data: bankTags = [] } = useQuery<QuestionTagDto[]>({
    queryKey: qk.bankTags(activeBankId ?? 0),
    queryFn: () => bankService.listTags(activeBankId!).then(r => r.data),
    enabled: !!activeBankId,
  });

  async function handleDraw() {
    if (!activeBankId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await bankService.drawRandom(activeBankId, Math.min(count, maxCount));
      setDrawn(res.data);
      setDrawKey(k => k + 1);
    } catch {
      setError(t("examDraw.errorDraw"));
    } finally {
      setLoading(false);
    }
  }

  async function handleDrawByDistribution() {
    if (!activeBankId) return;
    const distribution = bankTags
      .map(tag => ({ tagId: tag.id, count: parseInt(tagDistribution[tag.id] ?? "0") || 0 }))
      .filter(d => d.count > 0);
    if (distribution.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const res = await bankService.drawByDistribution(activeBankId, distribution);
      setDrawn(res.data);
      setDrawKey(k => k + 1);
    } catch {
      setError(t("examDraw.errorDraw"));
    } finally {
      setLoading(false);
    }
  }

  if (banksLoading) return (
    <div className="space-y-3">
      {[0, 1, 2].map(i => <Skeleton key={i} className="h-10 w-full" />)}
    </div>
  );

  if (banks.length === 0) return (
    <div className="py-12 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
      <Icon.GraduationCap size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
      <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
        {t("examDraw.noBanks")}
      </p>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Controls */}
      <div
        className="flex flex-wrap items-end gap-4 p-4"
        style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
      >
        <div className="flex flex-col gap-1 min-w-45">
          <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
            {t("examDraw.bankLabel")}
          </label>
          <select
            className="px-3 py-2 text-sm"
            style={{
              background: "var(--color-ink-200)",
              border: "1px solid var(--color-border-hi)",
              color: "var(--color-txt-1)",
            }}
            value={activeBankId ?? ""}
            onChange={e => {
              const id = Number(e.target.value);
              setSelectedBankId(id);
              setCount(prev => {
                const newMax = banks.find(b => b.id === id)?.questionCount ?? 1;
                return Math.min(prev, newMax);
              });
              setDrawn(null);
            }}
          >
            {banks.map(b => (
              <option key={b.id} value={b.id}>
                {b.name} ({t("examDraw.questionsCount", { count: b.questionCount })})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
            {t("examDraw.countLabel")}
            {activeBank && (
              <span className="ml-1 normal-case font-normal" style={{ color: "var(--color-txt-4)" }}>
                ({t("examDraw.maxCount", { count: maxCount })})
              </span>
            )}
          </label>
          <input
            type="number"
            min={1}
            max={maxCount}
            value={count}
            onChange={e => setCount(Math.max(1, Math.min(maxCount, Number(e.target.value))))}
            className="w-24 px-3 py-2 text-sm"
            style={{
              background: "var(--color-ink-200)",
              border: "1px solid var(--color-border-hi)",
              color: "var(--color-txt-1)",
            }}
          />
        </div>

        <Button
          onClick={handleDraw}
          disabled={loading || !activeBankId || maxCount === 0}
          className="flex items-center gap-2"
        >
          <Icon.Refresh size={14} spinning={loading} />
          {drawn ? t("examDraw.drawAgain") : t("examDraw.draw")}
        </Button>

        {bankTags.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowTagDistrib(v => !v)}
          >
            {t("quiz.byTags")}
          </Button>
        )}
      </div>

      {showTagDistrib && bankTags.length > 0 && (
        <div
          className="p-3 space-y-2"
          style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
        >
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
            {t("quiz.tagDistribTitle")}
          </p>
          {bankTags.map(tag => (
            <div key={tag.id} className="flex items-center gap-2">
              <span className="text-xs min-w-24" style={{ color: tag.color, fontWeight: 600 }}>{tag.name}</span>
              <input
                type="number"
                min={0}
                className="w-14 px-2 py-1 text-xs outline-none"
                style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" }}
                value={tagDistribution[tag.id] ?? ""}
                onChange={e => setTagDistribution(d => ({ ...d, [tag.id]: e.target.value }))}
                placeholder="0"
              />
            </div>
          ))}
          <Button size="xs" variant="ghost" icon={<Icon.Refresh size={11} />} onClick={handleDrawByDistribution} disabled={loading}>
            {t("quiz.tagDistribApply")}
          </Button>
        </div>
      )}

      {error && (
        <p
          className="text-sm px-3 py-2"
          style={{
            color: "var(--color-danger)",
            background: "rgba(255,80,80,0.08)",
            border: "1px solid rgba(255,80,80,0.2)",
          }}
        >
          {error}
        </p>
      )}

      {/* Drawn questions — only text, no answers */}
      {drawn && (
        <div key={drawKey} className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
            {t("examDraw.drawnTitle", { count: drawn.length })}
          </p>

          {drawn.length === 0 ? (
            <div className="py-8 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
              <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
                {t("examDraw.notEnough")}
              </p>
            </div>
          ) : (
            drawn.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 flex items-start gap-3"
                style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
              >
                <span
                  className="text-sm font-mono font-bold shrink-0 mt-0.5 w-6 text-right"
                  style={{ color: "var(--color-primary-300)" }}
                >
                  {idx + 1}.
                </span>
                <p className="text-sm font-medium flex-1" style={{ color: "var(--color-txt-1)" }}>
                  {q.text}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

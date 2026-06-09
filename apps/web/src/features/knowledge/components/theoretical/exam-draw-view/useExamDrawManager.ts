import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../../shared/queryKeys";
import { bankService } from "@tapizlabs/sdk/resources/knowledge/knowledgeService";
import type { QuestionDrawDto, QuestionTagDto } from "../../../models/QuestionBank";

interface UseExamDrawManagerParams {
  subjectId: number;
  errorMessage: string;
}

export function useExamDrawManager({ subjectId, errorMessage }: UseExamDrawManagerParams) {
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [count, setCount] = useState(1);
  const [drawn, setDrawn] = useState<QuestionDrawDto[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tagDistribution, setTagDistribution] = useState<Record<number, string>>({});

  const { data: banks = [], isLoading: banksLoading } = useQuery({
    queryKey: qk.questionBanks(subjectId),
    queryFn: () => bankService.list(subjectId).then((response) => response.data.data),
  });

  const activeBankId = selectedBankId ?? banks[0]?.id ?? null;
  const activeBank = banks.find((bank) => bank.id === activeBankId);
  const maxCount = activeBank?.questionCount ?? 1;

  const { data: bankTags = [] } = useQuery<QuestionTagDto[]>({
    queryKey: qk.bankTags(activeBankId ?? 0),
    queryFn: () => bankService.listTags(activeBankId!).then((response) => response.data),
    enabled: !!activeBankId,
  });

  const selectBank = (bankId: number) => {
    setSelectedBankId(bankId);
    setCount((previousCount) => {
      const newMax = banks.find((bank) => bank.id === bankId)?.questionCount ?? 1;
      return Math.min(previousCount, newMax);
    });
    setDrawn(null);
    setTagDistribution({});
    setError(null);
  };

  const setSafeCount = (value: number) => {
    const safeValue = Math.max(1, Math.min(maxCount, Number.isFinite(value) ? value : 1));
    setCount(safeValue);
  };

  const drawRandomQuestions = async () => {
    if (!activeBankId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await bankService.drawRandom(activeBankId, Math.min(count, maxCount));
      setDrawn(response.data);
    } catch {
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const drawByTagDistribution = async () => {
    if (!activeBankId) return;
    const distribution = bankTags
      .map((tag) => ({
        tagId: tag.id,
        count: parseInt(tagDistribution[tag.id] ?? "0", 10) || 0,
      }))
      .filter((entry) => entry.count > 0);

    if (distribution.length === 0) return;

    setLoading(true);
    setError(null);
    try {
      const response = await bankService.drawByDistribution(activeBankId, distribution);
      setDrawn(response.data);
    } catch {
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const resetInputs = () => {
    setSelectedBankId(null);
    setCount(1);
    setDrawn(null);
    setError(null);
    setTagDistribution({});
  };

  return {
    selectedBankId,
    count,
    drawn,
    loading,
    error,
    tagDistribution,
    banks,
    banksLoading,
    activeBankId,
    activeBank,
    maxCount,
    bankTags,
    setTagDistribution,
    selectBank,
    setSafeCount,
    drawRandomQuestions,
    drawByTagDistribution,
    resetInputs,
  };
}

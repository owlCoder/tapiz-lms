import { useTranslation } from "react-i18next";
import { CheckCircle, Database, WarningTriangle } from "@tapizlabs/ui";
import type { QuestionStatEntry } from "../../../../models/Quiz";

interface QuestionQualityDetailsProps {
  question: QuestionStatEntry;
}

const SIGNAL_KEYS: Record<QuestionStatEntry["quality"]["signals"][number], string> = {
  too_easy: "quiz.qstats.signalTooEasy",
  too_hard: "quiz.qstats.signalTooHard",
  non_functioning_distractor: "quiz.qstats.signalWeakDistractor",
  low_discrimination: "quiz.qstats.signalLowDiscrimination",
  negative_discrimination: "quiz.qstats.signalNegativeDiscrimination",
};

const CONFIDENCE_KEYS: Record<QuestionStatEntry["quality"]["confidence"], string> = {
  insufficient: "quiz.qstats.confidenceInsufficient",
  limited: "quiz.qstats.confidenceLimited",
  moderate: "quiz.qstats.confidenceModerate",
  high: "quiz.qstats.confidenceHigh",
};

export function QuestionQualityDetails({ question }: QuestionQualityDetailsProps) {
  const { t } = useTranslation("knowledge");
  const weakDistractors = question.options.filter((option) => option.status === "non_functioning");

  if (!question.quality.sufficientData) {
    return (
      <div className="flex items-start gap-1.5 text-xs text-txt-4">
        <Database className="mt-0.5 shrink-0" size={14} aria-hidden="true" />
        <span>{t("quiz.qstats.insufficientSample", {
          count: question.quality.responseCount,
          minimum: question.quality.minimumResponses,
        })}</span>
      </div>
    );
  }

  if (!question.quality.reviewCandidate) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-good">
        <CheckCircle size={14} aria-hidden="true" />
        <span>{t("quiz.qstats.statusHealthy")} · {t(CONFIDENCE_KEYS[question.quality.confidence])}</span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-warn">
        <WarningTriangle size={14} aria-hidden="true" />
        <span>{t("quiz.qstats.statusReview")} · {t(CONFIDENCE_KEYS[question.quality.confidence])}</span>
      </div>
      <ul className="space-y-1 text-xs text-txt-3">
        {question.quality.signals.map((signal) => (
          <li key={signal}>{t(SIGNAL_KEYS[signal])}</li>
        ))}
      </ul>
      {weakDistractors.length > 0 && (
        <div className="space-y-1 border-t border-border/60 pt-1.5 text-xs text-txt-4">
          <p className="font-medium text-txt-3">{t("quiz.qstats.weakDistractors")}</p>
          {weakDistractors.map((option) => (
            <p key={option.optionId} title={option.optionText} className="truncate">
              {option.optionText}: {t("quiz.qstats.selectionRate", { value: option.selectionPercentage })}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

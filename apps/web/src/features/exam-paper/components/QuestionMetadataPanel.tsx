import {
  BaseModal,
  Button,
  Check,
  Edit,
  FieldLabel,
  SegmentedTabs,
  X,
} from "@tapizlabs/ui";
import type { ExamPaperDifficulty } from "@tapizlabs/sdk/exams";
import { useState } from "react";
import { ChevronsDown, ChevronsUp, HelpCircle, Minus } from "@tapizlabs/ui";

export interface QuestionMetadata {
  outcome: string;
  topic: string;
  difficulty: ExamPaperDifficulty;
}

const DIFFICULTY_ICONS = {
  unspecified: <HelpCircle size={14} />,
  easy: <ChevronsDown size={14} />,
  medium: <Minus size={14} />,
  hard: <ChevronsUp size={14} />,
};

interface QuestionMetadataPanelProps {
  isOpen: boolean;
  questionText: string;
  value: QuestionMetadata;
  labels: {
    title: string;
    subtitle: string;
    outcome: string;
    outcomePlaceholder: string;
    topic: string;
    topicPlaceholder: string;
    difficulty: string;
    save: string;
    cancel: string;
    difficulties: Record<ExamPaperDifficulty, string>;
  };
  onClose: () => void;
  onSave: (value: QuestionMetadata) => void;
}

export function QuestionMetadataPanel({
  isOpen,
  questionText,
  value,
  labels,
  onClose,
  onSave,
}: QuestionMetadataPanelProps) {
  const [draft, setDraft] = useState(value);

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      icon={<Edit size={18} />}
      title={labels.title}
      subtitle={labels.subtitle}
      footer={(
        <>
          <Button type="button" variant="secondary" icon={<X size={15} />} onClick={onClose}>{labels.cancel}</Button>
          <Button type="button" variant="primary" icon={<Check size={15} />} onClick={() => onSave(draft)}>{labels.save}</Button>
        </>
      )}
    >
      <div className="space-y-4 text-left">
        <p className="rounded-xl bg-(--tapiz-bg-surface-muted) px-3 py-2.5 text-sm font-medium text-txt-1">{questionText}</p>
        <div>
          <FieldLabel htmlFor="question-outcome">{labels.outcome}</FieldLabel>
          <input id="question-outcome" className="input-field w-full" value={draft.outcome} onChange={(event) => setDraft((current) => ({ ...current, outcome: event.target.value }))} placeholder={labels.outcomePlaceholder} maxLength={160} />
        </div>
        <div>
          <FieldLabel htmlFor="question-topic">{labels.topic}</FieldLabel>
          <input id="question-topic" className="input-field w-full" value={draft.topic} onChange={(event) => setDraft((current) => ({ ...current, topic: event.target.value }))} placeholder={labels.topicPlaceholder} maxLength={160} />
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-txt-3">{labels.difficulty}</p>
          <SegmentedTabs
            activeId={draft.difficulty}
            onChange={(difficulty) => setDraft((current) => ({ ...current, difficulty: difficulty as ExamPaperDifficulty }))}
            items={(["unspecified", "easy", "medium", "hard"] as const).map((difficulty) => ({
              id: difficulty,
              label: labels.difficulties[difficulty],
              icon: DIFFICULTY_ICONS[difficulty],
            }))}
          />
        </div>
      </div>
    </BaseModal>
  );
}

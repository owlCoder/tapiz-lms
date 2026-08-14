import {
  Button,
  Check,
  Edit,
  Input,
  SegmentedTabs,
  SidePanel,
  X,
} from "@tapizlabs/ui";
import type { ExamPaperDifficulty } from "@tapizlabs/sdk/exams";
import { useState } from "react";

export interface QuestionMetadata {
  outcome: string;
  topic: string;
  difficulty: ExamPaperDifficulty;
}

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
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={labels.title}
      subtitle={labels.subtitle}
      icon={<Edit size={18} className="text-primary-300" />}
      closeLabel={labels.cancel}
      footer={
        <div className="flex gap-2">
          <Button
            type="button"
            variant="primary"
            fullWidth
            icon={<Check size={14} />}
            onClick={() => onSave(draft)}
          >
            {labels.save}
          </Button>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            icon={<X size={14} />}
            onClick={onClose}
          >
            {labels.cancel}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-border/55 bg-surface-subtle/55 p-3">
          <p className="text-sm font-medium leading-6 text-txt-1">
            {questionText}
          </p>
        </div>
        <label className="block text-xs font-semibold text-txt-3">
          {labels.outcome}
          <Input
            className="mt-1.5"
            value={draft.outcome}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                outcome: event.target.value,
              }))
            }
            placeholder={labels.outcomePlaceholder}
            maxLength={160}
          />
        </label>
        <label className="block text-xs font-semibold text-txt-3">
          {labels.topic}
          <Input
            className="mt-1.5"
            value={draft.topic}
            onChange={(event) =>
              setDraft((current) => ({ ...current, topic: event.target.value }))
            }
            placeholder={labels.topicPlaceholder}
            maxLength={160}
          />
        </label>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-txt-3">
            {labels.difficulty}
          </p>
          <SegmentedTabs
            activeId={draft.difficulty}
            onChange={(difficulty) =>
              setDraft((current) => ({
                ...current,
                difficulty: difficulty as ExamPaperDifficulty,
              }))
            }
            items={(["unspecified", "easy", "medium", "hard"] as const).map(
              (difficulty) => ({
                id: difficulty,
                label: labels.difficulties[difficulty],
              }),
            )}
          />
        </div>
      </div>
    </SidePanel>
  );
}

import { useTranslation } from "react-i18next";
import { Button, ChevronLeft, ChevronRight, RefreshCw } from "@tapizlabs/ui";

interface StudyCard {
  id: number;
  question: string;
  answer: string;
}

interface FlashcardFlipCardProps {
  card: StudyCard;
  flipped: boolean;
  onFlip: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function FlashcardFlipCard({ card, flipped, onFlip, onPrevious, onNext }: FlashcardFlipCardProps) {
  const { t } = useTranslation("flashcards");

  return (
    <div className="space-y-4">
      <div className="flex min-h-56 items-center justify-center py-4" style={{ perspective: "1200px" }}>
        <button
          type="button"
          onClick={onFlip}
          className="relative min-h-56 w-full text-center"
          style={{
            transformStyle: "preserve-3d",
            transition: "transform 0.5s ease",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          <div
            className="absolute inset-0 flex items-center justify-center rounded-2xl border border-border/60 bg-ink-200 p-6 transition-colors hover:border-primary-300/30"
            style={{ backfaceVisibility: "hidden" }}
          >
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary-300">
                {t("study.question")}
              </span>
              <p className="text-lg text-txt-1">{card.question}</p>
            </div>
          </div>
          <div
            className="absolute inset-0 flex items-center justify-center rounded-2xl border border-primary-300/30 bg-ink-200 p-6"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary-300">
                {t("study.answer")}
              </span>
              <p className="text-lg text-txt-1">{card.answer}</p>
            </div>
          </div>
        </button>
      </div>

      <div className="flex items-center justify-center gap-2">
        <Button variant="secondary" size="sm" icon={<ChevronLeft size={14} />} onClick={onPrevious}>
          {t("study.previous")}
        </Button>
        <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={onFlip}>
          {t("study.flip")}
        </Button>
        <Button variant="secondary" size="sm" iconRight={<ChevronRight size={14} />} onClick={onNext}>
          {t("study.next")}
        </Button>
      </div>
    </div>
  );
}

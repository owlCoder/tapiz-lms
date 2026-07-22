import { useTranslation } from "react-i18next";
import { Layers, SidePanel } from "@tapizlabs/ui";
import { useStudySession } from "../hooks/useStudySession";
import { FlashcardFlipCard } from "./FlashcardFlipCard";

interface StudyCard {
  id: number;
  question: string;
  answer: string;
}

interface FlashcardStudyModeProps {
  cards: StudyCard[];
  title: string;
  onClose: () => void;
}

export function FlashcardStudyMode({ cards, title, onClose }: FlashcardStudyModeProps) {
  const { t } = useTranslation("flashcards");
  const { card, index, flipped, flip, goPrevious, goNext } = useStudySession(cards);

  if (cards.length === 0) return null;

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={title}
      subtitle={t("study.progress", { current: index + 1, total: cards.length })}
      icon={<Layers size={18} className="text-primary-300" />}
      width="md"
      closeLabel={t("detail.close")}
    >
      <FlashcardFlipCard card={card} flipped={flipped} onFlip={flip} onPrevious={goPrevious} onNext={goNext} />
    </SidePanel>
  );
}

import { useState } from "react";

interface StudyCard {
  id: number;
  question: string;
  answer: string;
}

export function useStudySession(cards: StudyCard[]) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const goTo = (next: number) => {
    setIndex(((next % cards.length) + cards.length) % cards.length);
    setFlipped(false);
  };

  return {
    card: cards[index],
    index,
    flipped,
    flip: () => setFlipped((v) => !v),
    goPrevious: () => goTo(index - 1),
    goNext: () => goTo(index + 1),
  };
}

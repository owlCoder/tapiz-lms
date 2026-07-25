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
    // `% 0` is NaN, so an empty set must not reach the wrap-around math.
    if (cards.length === 0) return;
    setIndex(((next % cards.length) + cards.length) % cards.length);
    setFlipped(false);
  };

  // `index` is only clamped inside `goTo`, so a card deleted elsewhere (or a refetch on window
  // focus) can shrink `cards` below the current index and leave `card` undefined for a consumer
  // that reads `card.question`. Clamping during render keeps the session on the last valid card.
  const safeIndex = cards.length > 0 ? Math.min(index, cards.length - 1) : 0;

  return {
    card: cards[safeIndex],
    index: safeIndex,
    flipped,
    flip: () => setFlipped((v) => !v),
    goPrevious: () => goTo(index - 1),
    goNext: () => goTo(index + 1),
  };
}

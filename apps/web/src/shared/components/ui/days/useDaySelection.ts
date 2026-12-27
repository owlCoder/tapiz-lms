import { useEffect, useState } from "react";
import { addDays, mondayOf, startOfDay } from "../../../models/days";

/** The clock, the chosen day and the shown weeks of an overview with a day strip. */
export function useDaySelection() {
  // Dates on these pages change by the minute at most.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const [offset, setOffset] = useState(0);
  // No day chosen means today, so the page follows midnight by itself.
  const [picked, setPicked] = useState<Date | null>(null);
  const today = startOfDay(now);

  const move = (next: number) => {
    setOffset(next);
    // The list follows the strip: another week starts on its Monday, the current one on today.
    setPicked(next === 0 ? null : addDays(mondayOf(today), next * 7));
  };

  return { now, today, selected: picked ?? today, offset, select: setPicked, move };
}

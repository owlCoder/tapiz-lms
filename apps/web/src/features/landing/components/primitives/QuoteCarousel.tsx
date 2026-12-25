import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "@tapizlabs/ui";

export type Testimonial = {
  quote: string;
  role: string;
  institution: string;
};

const AUTO_ADVANCE_MS = 10000;

/*
 * Testimonial pull-quote carousel rendered as a single card (surface,
 * border, soft elevation) rather than bare text on the section background.
 * Auto-advances every 10s; any manual prev/next/dot interaction resets the
 * timer instead of fighting it. No names are shown (anonymized reviews) —
 * only role + institution.
 */
export function QuoteCarousel({
  quotes,
  prevLabel,
  nextLabel,
}: {
  quotes: Testimonial[];
  prevLabel: string;
  nextLabel: string;
}) {
  const [index, setIndex] = useState(0);
  const current = quotes[index];

  const goTo = (next: number) => setIndex((next + quotes.length) % quotes.length);

  useEffect(() => {
    if (quotes.length < 2) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % quotes.length);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [quotes.length, index]);

  if (!current) return null;

  return (
    <div className="lp-trust-quote-card">
      <blockquote className="lp-trust-quote">
        <span className="lp-trust-quote-text">{current.quote}</span>
      </blockquote>
      <div className="lp-trust-attribution">
        <span>{current.role} &middot; {current.institution}</span>
      </div>
      <div className="lp-trust-dots">
        <button type="button" aria-label={prevLabel} className="lp-trust-nav" onClick={() => goTo(index - 1)}>
          <ChevronLeft size={16} />
        </button>
        {quotes.map((quote, dotIndex) => (
          <button
            key={quote.quote}
            type="button"
            aria-label={quote.role}
            aria-current={dotIndex === index}
            className={`lp-trust-dot${dotIndex === index ? " is-active" : ""}`}
            onClick={() => setIndex(dotIndex)}
          />
        ))}
        <button type="button" aria-label={nextLabel} className="lp-trust-nav" onClick={() => goTo(index + 1)}>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

interface DocumentRulerProps {
  pageWidthMm: number;
  marginMm: number;
  zoom: number;
}

const MM = 3.779528;

/** The ruler over the page: centimetres counted from the left margin, the margins shaded. */
export function DocumentRuler({ pageWidthMm, marginMm, zoom }: DocumentRulerProps) {
  const cm = 10 * MM * zoom;
  const margin = marginMm * MM * zoom;
  const width = pageWidthMm * MM * zoom;
  const first = -Math.floor(margin / cm);
  const marks = Array.from({ length: Math.floor((width - margin) / cm) - first + 1 }, (_, i) => first + i);

  return (
    <div aria-hidden="true" className="hidden shrink-0 justify-center overflow-hidden border-b border-(--tapiz-card-border) bg-(--tapiz-bg-surface-muted) py-1 md:flex">
      <div className="relative h-4 shrink-0 bg-(--tapiz-bg-surface) text-3xs text-txt-4" style={{ width }}>
        <span className="absolute inset-y-0 left-0 bg-(--tapiz-bg-soft)" style={{ width: margin }} />
        <span className="absolute inset-y-0 right-0 bg-(--tapiz-bg-soft)" style={{ width: margin }} />
        {marks.map((mark) => (
          <span key={mark} className="absolute top-0 -translate-x-1/2 leading-4 tabular-nums" style={{ left: margin + mark * cm }}>
            {mark === 0 ? "|" : Math.abs(mark)}
          </span>
        ))}
      </div>
    </div>
  );
}

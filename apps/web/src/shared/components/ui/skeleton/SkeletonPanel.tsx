/** A card with rows that are still on their way: a mark, two lines and what stands at the end. */
export function SkeletonPanel({ rows, className = "" }: { rows: number; className?: string }) {
  return (
    <span className={`tapiz-skeleton-panel ${className}`.trim()}>
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} className="tapiz-skeleton-row">
          <span className="tapiz-bone tapiz-skeleton-row__mark" />
          <span className="tapiz-skeleton-row__lines">
            <span className="tapiz-bone" />
            <span className="tapiz-bone" />
          </span>
          <span className="tapiz-bone tapiz-skeleton-row__end" />
        </span>
      ))}
    </span>
  );
}

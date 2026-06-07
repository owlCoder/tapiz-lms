export function PageSkeleton() {
  return (
    <div className="tapiz-page-skeleton" role="status" aria-live="polite" aria-label="Loading Tapiz">
      <div className="tapiz-page-skeleton-card">
        <div className="tapiz-page-skeleton-mark" aria-hidden="true" />
        <strong>Tapiz LMS</strong>
        <span>Loading workspace…</span>
      </div>
    </div>
  );
}

export function ChangelogSkeleton() {
  return (
    <div className="lp-changelog-skeleton">
      {[1, 2, 3].map((item) => (
        <div key={item} className="lp-changelog-skeleton-card" />
      ))}
    </div>
  );
}

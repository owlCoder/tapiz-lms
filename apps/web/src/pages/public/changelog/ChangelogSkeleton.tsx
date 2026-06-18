export function ChangelogSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-[140px] animate-pulse bg-ink-200 p-6" />
      ))}
    </div>
  );
}

interface SkeletonRowProps {
  last?: boolean;
}

export function SkeletonRow({ last }: SkeletonRowProps) {
  return (
    <div
      className={`flex items-center justify-between px-4 sm:px-5 py-3.5 animate-pulse bg-ink-200 ${last ? "border-b-0" : "border-b border-border"}`}
    >
      <div className="h-3 w-32 sm:w-48 rounded bg-ink-400" />
      <div className="flex items-center gap-3">
        <div className="h-3 w-10 rounded hidden sm:block bg-ink-400" />
        <div className="h-5 w-24 rounded bg-ink-400" />
      </div>
    </div>
  );
}
